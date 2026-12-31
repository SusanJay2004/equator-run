using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;

namespace EquatorRun {
    internal sealed class PatchAction {
        internal Record Before, After;
        internal string Relative;
        internal bool Same;
        internal string Id;
        internal readonly List<Span> Steps=new List<Span>();
        internal struct Span {
            internal long Offset, Count;
            internal bool Copy;
        }
    }

    // Only signed recipes may name files, including during crash recovery.
    // A recipe never reads from a different file than the one it replaces.
    internal sealed class InstallDelta {
        readonly string root, cache;
        readonly UpdateChannel channel;
        readonly UpdateRoute route;
        readonly byte[] recipe;
        readonly List<PatchAction> entries=new List<PatchAction>();
        readonly byte[] buffer=new byte[512*1024];
        readonly CancellationToken stop;
        readonly Action<int,string,long,long> progress;

        internal const string Pending="transaction", Done="committed";
        static void Check(bool condition) { UpdateChannel.Require(condition); }
        static long Size(string value) { return UpdateChannel.Number(value,128L<<30); }
        static byte[] ReadBytes(BinaryReader input,int max) {
            int count=input.ReadInt32();
            Check(count>0 && count<=max);
            byte[] data=input.ReadBytes(count);
            Check(data.Length==count);
            return data;
        }
        internal InstallDelta(string root,string cache,UpdateChannel channel,UpdateRoute route,
                              byte[] recipe,CancellationToken stop,Action<int,string,long,long> progress) {
            this.root=root;
            this.cache=cache;
            this.channel=channel;
            this.route=route;
            this.recipe=recipe;
            this.stop=stop;
            this.progress=progress;
            Check(UpdateChannel.Digest(recipe)==route.RecipeSha);
            Parse();
        }

        void Parse() {
            var seen=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            long total=0;
            using(var lines=new StringReader(UpdateChannel.Strict.GetString(recipe))) {
                Check(lines.ReadLine()=="EQD1\t"+route.From+"\t"+channel.Target);
                string line;
                while((line=lines.ReadLine())!=null) {
                    string[] row=line.Split('\t');
                    bool change=row[0]=="F";
                    Check(change?row.Length==7:(row[0]=="K"||row[0]=="D") && row.Length==4);
                    string name=row[row.Length-1];
                    Check(seen.Add(name));
                    SafePaths.Under(root,name);
                    var file=new PatchAction{Relative=name,Same=row[0]=="K",
                        Id=route.RecipeSha.Substring(0,20)+"-"+entries.Count.ToString(CultureInfo.InvariantCulture)};
                    if(row[1]=="-1")Check(change && row[2]=="-");
                    else file.Before=new Record{Name=name,Size=Size(row[1]),Sha=UpdateChannel.Sha(row[2])};
                    if(file.Same)file.After=file.Before;
                    if(change) {
                        file.After=new Record{Name=name,Size=Size(row[3]),Sha=UpdateChannel.Sha(row[4])};
                        total+=file.After.Size;
                        int count=(int)UpdateChannel.Number(row[5],1000000);
                        long sum=0;
                        for(int i=0;i<count;i++) {
                            string[] op=lines.ReadLine().Split('\t');
                            Check(op.Length==3 && (op[0]=="C"||op[0]=="L"));
                            var part=new PatchAction.Span{Copy=op[0]=="C",Offset=Size(op[1]),Count=Size(op[2])};
                            Check(part.Count>0 && (part.Copy?
                                file.Before!=null && part.Offset+part.Count<=file.Before.Size:part.Offset==0));
                            sum+=part.Count;
                            file.Steps.Add(part);
                        }
                        Check(sum==file.After.Size);
                    }
                    entries.Add(file);
                }
            }
            Check(total==route.Stage && entries.Count>0 && entries.Last().Relative==Catalog.Exe);
            CheckIdentity(Catalog.Exe,route.LauncherSha,channel.LauncherSha);
            CheckIdentity(UpdateChannel.Script,route.ScriptSha,channel.ScriptSha);
        }

        void CheckIdentity(string key,string before,string after) {
            var f=entries.Single(x=>x.Relative==key);
            Check(f.Before!=null && f.After!=null && f.Before.Sha==before && f.After.Sha==after);
        }

        string Scratch(string name) {return SafePaths.Under(cache,name);}
        string Stage(PatchAction a){return Scratch(a.Id+".staged");}
        string Backup(PatchAction a){return Scratch(a.Id+".previous");}
        string Live(PatchAction a){return SafePaths.Under(root,a.Relative);}

        void VerifyOriginal() {
            var reader=new Archive(null,stop);
            long n=0,total=entries.Where(x=>x.Before!=null).Sum(x=>x.Before.Size);
            foreach(var a in entries) {
                stop.ThrowIfCancellationRequested();
                string file=Live(a);
                if(a.Before==null) {
                    if(File.Exists(file)||Directory.Exists(file))
                        throw new IOException("新增文件与本机文件重名，已保留原文件  "+a.Relative);
                } else {
                    if(!reader.Matches(file,a.Before,k=>progress(2,"检查本机游戏",n+k,total)))
                        throw new InvalidDataException("原游戏文件有改动，已停止更新  "+a.Relative);
                    n+=a.Before.Size;
                }
            }
        }

        void Rebuild(Stream patch) {
            long written=0;
            foreach(var a in entries) {
                if(a.Same || a.After==null)continue;
                stop.ThrowIfCancellationRequested();
                string path=Stage(a);
                if(File.Exists(path))File.Delete(path);
                using(var output=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None,262144))
                using(var source=a.Before==null?null:new FileStream(Live(a),FileMode.Open,FileAccess.Read,FileShare.Read,262144))
                using(var sha=new SHA256CryptoServiceProvider()) {
                    foreach(var part in a.Steps) {
                        Stream input=patch;
                        if(part.Copy) {
                            if(source.Position!=part.Offset)source.Position=part.Offset;
                            input=source;
                        }
                        for(long left=part.Count;left>0;) {
                            stop.ThrowIfCancellationRequested();
                            int n=input.Read(buffer,0,(int)Math.Min(buffer.Length,left));
                            if(n<=0)throw new EndOfStreamException("更新数据不完整");
                            output.Write(buffer,0,n);
                            sha.TransformBlock(buffer,0,n,null,0);
                            written+=n;
                            left-=n;
                            progress(3,"合并更新内容",written,route.Stage);
                        }
                    }
                    sha.TransformFinalBlock(buffer,0,0);
                    output.Flush(true);
                    if(output.Length!=a.After.Size || Catalog.Digest(sha.Hash)!=a.After.Sha)
                        throw new InvalidDataException("合并校验失败  "+a.Relative);
                }
            }
            Check(written==route.Stage && patch.ReadByte()==-1);
        }

        void WriteJournal() {
            string temp=Scratch("journal.tmp");
            if(File.Exists(temp))File.Delete(temp);
            using(var output=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None))
            using(var record=new BinaryWriter(output)) {
                record.Write(channel.Signed.Length);
                record.Write(channel.Signed);
                record.Write(recipe.Length);
                record.Write(recipe);
                record.Flush();
                output.Flush(true);
            }
            File.Move(temp,Scratch(Pending));
        }

        void Commit() {
            foreach(var a in entries) {
                if(!a.Same && File.Exists(Backup(a)))throw new IOException("检测到未完成的更新");
            }
            stop.ThrowIfCancellationRequested();
            if(UpdateTransfer.Playing(root))throw new IOException("游戏正在运行，将在下次启动时更新");
            int changes=entries.Count(x=>!x.Same);
            progress(4,"保存新版本",0,changes);
            WriteJournal();
            try {
                int n=0;
                foreach(var a in entries) {
                    if(a.Same)continue;
                    string target=Live(a);
                    if(a.Before==null) {
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        File.Move(Stage(a),Live(a));
                    } else if(a.After==null) {
                        File.Move(target,Backup(a));
                    } else {
                        File.Replace(Stage(a),target,Backup(a),true);
                    }
                    n++;
#if UPDATE_QA
                    if(Environment.GetEnvironmentVariable("EQUATOR_TEST_CRASH_AFTER")==n.ToString())Environment.Exit(74);
                    if(Environment.GetEnvironmentVariable("EQUATOR_TEST_THROW_AFTER")==n.ToString())throw new IOException("test rollback");
#endif
                    progress(4,"保存新版本",n,changes);
                }
                File.Move(Scratch(Pending),Scratch(Done));
            } catch {
                Rollback();
                throw;
            }
            Cleanup(true);
        }

        // Replay the reverse transaction after an interruption. Never infer
        // ownership from timestamps or overwrite an unexpected local file.
        void Rollback() {
            foreach(var a in entries.AsEnumerable().Reverse()) {
                if(a.Same)continue;
                string path=Live(a),old=Backup(a);
                if(a.Before==null) {
                    if(!File.Exists(Stage(a)) && File.Exists(path)) {
                        Check(SafePaths.Matches(path,a.After));
                        File.Delete(path);
                    }
                } else if(File.Exists(old)) {
                    Check(SafePaths.Matches(old,a.Before));
                    if(File.Exists(path)) {
                        Check(a.After!=null && SafePaths.Matches(path,a.After));
                        File.Replace(old,path,null,true);
                    } else File.Move(old,path);
                } else Check(SafePaths.Matches(path,a.Before));
            }
            File.Delete(Scratch(Pending));
            Cleanup(false);
        }

        void Cleanup(bool success) {
            // A running launcher may still hold the old image on Windows.
            // Keep the signed committed marker until the next launch then.
            try {
                foreach(var a in entries) {
                    if(a.Same)continue;
                    File.Delete(Stage(a));
                }
                if(success) {
                    foreach(var p in route.Parts)File.Delete(Scratch(p.Name+".partial"));
                    foreach(var a in entries)if(!a.Same)File.Delete(Backup(a));
                    File.Delete(Scratch(Done));
                }
                if(!Directory.EnumerateFileSystemEntries(cache).Any())Directory.Delete(cache,false);
            } catch(IOException){}catch(UnauthorizedAccessException){}
        }

        internal static void Recover(string root,string cache) {
            if(!Directory.Exists(cache))return;
            SafePaths.Ordinary(cache);
            foreach(string name in new[]{Done,Pending}) {
                string file=SafePaths.Under(cache,name);
                if(!File.Exists(file))continue;
                InstallDelta job;
                using(var input=new BinaryReader(File.OpenRead(file))) {
                    var channel=new UpdateChannel(ReadBytes(input,UpdateChannel.MaxBytes));
                    var recipe=ReadBytes(input,UpdateChannel.MaxRecipe);
                    string hash=UpdateChannel.Digest(recipe);
                    var route=channel.Routes.Single(x=>x.RecipeSha==hash);
                    job=new InstallDelta(root,cache,channel,route,recipe,CancellationToken.None,null);
                }
                if(name==Pending)job.Rollback();
                else job.Cleanup(true);
            }
        }

        internal static void Apply(string root,string cache,UpdateChannel channel,UpdateRoute route,
                                  List<string> files,CancellationToken stop,Action<int,string,long,long> progress) {
            InstallDelta job=null;
            try {
                using(var parts=new PartsStream(route.Parts,files))
                using(var payload=new GZipStream(parts,CompressionMode.Decompress))
                using(var reader=new BinaryReader(payload)) {
                    job=new InstallDelta(root,cache,channel,route,ReadBytes(reader,UpdateChannel.MaxRecipe),stop,progress);
                    job.VerifyOriginal();
                    job.Rebuild(payload);
                }
                job.Commit();
            } finally {
                if(job!=null && Directory.Exists(cache) && !File.Exists(job.Scratch(Pending)) &&
                   !File.Exists(job.Scratch(Done)))job.Cleanup(false);
            }
        }
    }
}

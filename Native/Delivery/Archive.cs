using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Globalization;

[assembly: AssemblyTitle("赤道 2070 · Equator Run")]
#if LAUNCHER
[assembly: AssemblyDescription("赤道 2070 · 启动与增量更新")]
#else
[assembly: AssemblyDescription("Windows 游戏安装器")]
#endif
[assembly: AssemblyCompany("Equator Run")]
[assembly: AssemblyProduct("Equator Run 2070")]
[assembly: AssemblyVersion("8.0.0.0")]
[assembly: AssemblyFileVersion("8.0.0.0")]

namespace EquatorRun {
    internal sealed class Record {
        internal string Name;
        internal long Size;
        internal string Sha;
    }

    internal sealed class Catalog {
        internal readonly List<Record> Parts = new List<Record>();
        internal readonly Dictionary<string, Record> Files =
            new Dictionary<string, Record>(StringComparer.OrdinalIgnoreCase);
        internal string Version;
        internal long Packed, Unpacked;
        internal const string Exe = "Equator.exe";
        internal static Stream Resource(string name) {
            Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
            if (s == null) throw new InvalidDataException("安装器缺少资源 " + name);
            return s;
        }
        internal static string PathUnder(string root, string name) {
            string prefix = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            if (name.Length == 0 || name.IndexOf(':') >= 0 || Path.IsPathRooted(name))
                throw new InvalidDataException("文件名无效");
            string path = Path.GetFullPath(Path.Combine(prefix, name.Replace('/', Path.DirectorySeparatorChar)));
            if (!path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("路径越界");
            return path;
        }
        internal Catalog() {
            using (StreamReader input = new StreamReader(Resource("install.txt"),Encoding.UTF8)) {
                string[] h = input.ReadLine().Split('\t');
                if (h.Length != 4 || h[0] != "version" || h[3] != Exe) throw new InvalidDataException("找不到安装清单");
                Version = new Version(h[1]).ToString(3);
                string line;
                while ((line = input.ReadLine()) != null) {
                    string[] f = line.Split('\t');
                    if(f.Length != 4 || f[2].Length != 64) throw new InvalidDataException("清单损坏");
                    Record rec = new Record { Name=f[3], Sha=f[2], Size=long.Parse(f[1],CultureInfo.InvariantCulture) };
                    if (rec.Size < 0) throw new InvalidDataException("文件大小无效");
                    if (f[0] == "part") {
                        if (Path.GetFileName(rec.Name) != rec.Name || rec.Size == 0) throw new InvalidDataException("分卷名称无效");
                        Packed += rec.Size;
                        Parts.Add(rec);
                    } else if (f[0] == "file") {
                        Unpacked += rec.Size;
                        Files.Add(rec.Name,rec);
                    } else throw new InvalidDataException("未知项目");
                }
                if (Packed != long.Parse(h[2],CultureInfo.InvariantCulture) || Parts.Count == 0 || !Files.ContainsKey(Exe))
                    throw new InvalidDataException("安装清单不完整");
            }
        }
        internal static string Digest(byte[] value) {
            return BitConverter.ToString(value).Replace("-", "").ToLowerInvariant();
        }
    }

    // Seekable view over verified, consecutive slices of an ordinary zip.
    // Only one handle remains open at a time. ZipArchive can read central
    // directory records and member streams straddling a part boundary.
    internal sealed class PartsStream : Stream {
        readonly IList<string> paths;
        readonly long[] offsets;
        FileStream active;
        int index=-1;
        long pos;
        public PartsStream(IList<Record> parts, IList<string> paths) {
            this.paths=paths;
            if(paths.Count != parts.Count) throw new InvalidDataException("分卷不完整");
            offsets=new long[paths.Count+1];
            for(int i=0;i<paths.Count;i++)offsets[i+1]=offsets[i]+parts[i].Size;
        }
        public override bool CanRead { get { return true; } }
        public override bool CanWrite { get { return false; } }
        public override bool CanSeek { get { return true; } }
        public override long Length { get { return offsets[paths.Count]; } }
        public override long Position {
            get { return pos; }
            set { if(value<0)throw new IOException("无效的文件偏移量");pos=value; }
        }
        public override int Read(byte[] buffer,int start,int count) {
            int read=0;
            while(read<count && pos<Length) {
                if(index<0 || pos<offsets[index] || pos>=offsets[index+1]) {
                    if(active!=null)active.Dispose();
                    index=Array.BinarySearch(offsets,pos);
                    if(index<0)index=(~index)-1;
                    active=new FileStream(paths[index],FileMode.Open,FileAccess.Read,FileShare.Read,131072);
                }
                long relative=pos-offsets[index];
                if(active.Position!=relative)active.Seek(relative,SeekOrigin.Begin);
                int amount=(int)Math.Min(offsets[index+1]-pos,count-read);
                int n=active.Read(buffer,start+read,amount);
                if(n<=0)throw new EndOfStreamException("分卷截断 " + Path.GetFileName(paths[index]));
                read+=n;
                pos+=n;
            }
            return read;
        }
        public override long Seek(long offset, SeekOrigin origin) {
            Position=checked(offset+(origin==SeekOrigin.Current?pos:origin==SeekOrigin.End?Length:0));
            return pos;
        }
        public override void Flush() {}
        public override void SetLength(long size){throw new NotSupportedException();}
        public override void Write(byte[] p,int at,int count){throw new NotSupportedException();}
        protected override void Dispose(bool disposing) {
            if(disposing && active!=null) active.Dispose();
            base.Dispose(disposing);
        }
    }

    internal sealed class Archive {
        readonly Catalog catalog;
        readonly CancellationToken stop;
        readonly byte[] buffer=new byte[262144];
        public Archive(Catalog catalog, CancellationToken stop) { this.catalog=catalog; this.stop=stop; }
        string Transfer(Stream input, Stream output, long limit, Action<long> tick) {
            using(SHA256 sha=new SHA256CryptoServiceProvider()) {
                int n;
                long at=0;
                while((n=input.Read(buffer,0,buffer.Length))>0) {
                    stop.ThrowIfCancellationRequested();
                    at+=n;
                    if(at>limit)throw new InvalidDataException("文件超过清单大小");
                    sha.TransformBlock(buffer,0,n,null,0);
                    if(output!=null)output.Write(buffer,0,n);
                    if(tick!=null)tick(at);
                }
                if(at!=limit)throw new EndOfStreamException("文件内容不完整");
                sha.TransformFinalBlock(buffer,0,0);
                return Catalog.Digest(sha.Hash);
            }
        }
        internal bool Matches(string path, Record item, Action<long> tick) {
            if(!File.Exists(path) || new FileInfo(path).Length!=item.Size)return false;
            using(var f=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,131072,FileOptions.SequentialScan))
                return Transfer(f,null,item.Size,tick)==item.Sha;
        }
        internal void Verify(string root, Action<long,string> progress) {
            long at=0;
            foreach(Record rec in catalog.Files.Values) {
                stop.ThrowIfCancellationRequested();
                if(!Matches(Catalog.PathUnder(root,rec.Name),rec,bytes=>progress(at+bytes,rec.Name)))
                    throw new InvalidDataException("校验未通过 " + rec.Name);
                at+=rec.Size;
            }
        }
        internal void Expand(IList<string> files,string staging,Action<long,string> progress) {
            long at=0;
            var todo=new Dictionary<string,Record>(catalog.Files,StringComparer.OrdinalIgnoreCase);
            using(var zip=new ZipArchive(new PartsStream(catalog.Parts,files),ZipArchiveMode.Read,false,Encoding.UTF8)) {
                foreach(ZipArchiveEntry e in zip.Entries) {
                    stop.ThrowIfCancellationRequested();
                    Record rec;
                    if(!todo.TryGetValue(e.FullName,out rec) || e.Length!=rec.Size)
                        throw new InvalidDataException("清单不匹配 " + e.FullName);
                    todo.Remove(e.FullName);
                    string path=Catalog.PathUnder(staging,rec.Name);
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    using(Stream input=e.Open())
                    using(var output=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None,131072)) {
                        string actual=Transfer(input,output,rec.Size,n=>progress(at+n,rec.Name));
                        if(actual!=rec.Sha)throw new InvalidDataException("文件校验未通过 " + e.FullName);
                    }
                    at+=rec.Size;
                }
            }
            if(todo.Count!=0 || at!=catalog.Unpacked)throw new InvalidDataException("解压结果不完整");
        }
    }
}

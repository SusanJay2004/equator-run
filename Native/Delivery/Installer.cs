using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Globalization;
using System.Threading;
using System.Reflection;
using System.Linq;

namespace EquatorRun {
    internal sealed class Installer {
        internal const string Page="https://github.com/SusanJay2004/equator-run/releases";
        readonly Catalog catalog;
        readonly string root,source;
        readonly Archive reader;
        readonly CancellationToken stop;
        readonly bool offline;
        readonly Action<int,string,long,long> progress;
        internal Installer(Catalog list,string path,bool local,CancellationToken token,Action<int,string,long,long> report) {
            catalog=list;
            root=Path.GetFullPath(path);
            source=Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
            offline=local;
            reader=new Archive(list,token);
            progress=report;
            stop=token;
        }
        static long Existing(string file) { return File.Exists(file)?new FileInfo(file).Length:0; }
        internal static string Volume(long size) {
            return size<(1L<<30)?(size/1048576d).ToString("0.0")+" MiB":(size/1073741824d).ToString("0.00")+" GiB";
        }
        internal static string Suggested(Catalog c) {
            var found=Shortcut.Installed();
            if(found.Count==1)return found.First();
            string parent=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            foreach(string home in new[]{@"D:\Games",parent,@"C:\Games"}) {
                string candidate=Path.Combine(home,"Equator Run 2070");
                if(SafePaths.LooksLike(candidate))found.Add(candidate);
            }
            if(found.Count==1)return found.First();
            long need=c.Packed+c.Unpacked+1073741824L;
            foreach(var disk in DriveInfo.GetDrives())try{
                if(disk.DriveType==DriveType.Fixed && disk.IsReady && disk.Name.StartsWith("D:",StringComparison.OrdinalIgnoreCase) &&
                   disk.AvailableFreeSpace>need) {parent=@"D:\Games";break;}
            }catch(IOException){}
            return Destination(c,parent);
        }
        // Recognition only suggests a directory. The signed route must match
        // both installed binaries before staging any changed files.
        internal static bool NeedsUpdate(Catalog c,string folder) {
            try {
                if(!SafePaths.LooksLike(folder))return false;
                return !SafePaths.Matches(SafePaths.Under(folder,UpdateChannel.Script),c.Files[UpdateChannel.Script]) ||
                    !SafePaths.Matches(SafePaths.Under(folder,Catalog.Exe),c.Files[Catalog.Exe]);
            }catch(IOException){return false;}catch(UnauthorizedAccessException){return false;}
        }

        void Upgrade() {
            using(var update=new UpdateTransfer(root)) {
                update.Recover();
                if(!NeedsUpdate(catalog,root))return;
                progress(6,"正在检查更新",0,0);
                if(!update.CheckForUpdate(false,catalog.Version))return;
                if(update.Channel.ScriptSha!=catalog.Files[UpdateChannel.Script].Sha ||
                   update.Channel.LauncherSha!=catalog.Files[Catalog.Exe].Sha)
                    throw new InvalidDataException("更新内容与安装器不匹配");
                update.Run(stop,(i,s,n,m)=>progress(6+i,s,n,m));
            }
        }
        internal static string Destination(Catalog c,string parent) {
            const string script="Equator/Content/Runtime/equator.cjs";
            var basis=Path.Combine(parent,"Equator Run 2070");
            var sibling=basis+" ("+c.Version+")";
            for(int i=0;i<=100;i++){
                string candidate=i==0?basis:i==1?sibling:sibling+" "+i;
                if(File.Exists(candidate))continue;
                if(!Directory.Exists(candidate))return candidate;
                try {
                    CheckFolder(candidate);
                    if(!Directory.EnumerateFileSystemEntries(candidate).Any())return candidate;
                    Record item;
                    if(!File.Exists(Catalog.PathUnder(candidate,Catalog.Exe)) ||
                       !c.Files.TryGetValue(script,out item))continue;
                    if(SafePaths.LooksLike(candidate) ||
                       new Archive(c,CancellationToken.None).Matches(Catalog.PathUnder(candidate,script),item,null))
                        return candidate;
                }catch(IOException){}catch(UnauthorizedAccessException){}
            }
            return sibling;
        }
        static void CheckFolder(string path) {
            if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)
                throw new IOException("请选择普通文件夹，避开链接目录");
        }
        static void CheckSpace(string location,long need) {
            var drive=new DriveInfo(Path.GetPathRoot(location));
            if(drive.AvailableFreeSpace<need)
                throw new IOException("空间不足，还差 "+Volume(need-drive.AvailableFreeSpace));
        }
        // A CDN may serve a smaller part of the requested open-ended range.
        // Return the first byte AFTER this response, not the size of the file.
        internal static long Bounds(HttpStatusCode status,string range,long length,long size,ref long start) {
            long end=size;
            if(status==HttpStatusCode.OK) start=0;
            else if(status==HttpStatusCode.PartialContent) {
                string head="bytes "+start.ToString(CultureInfo.InvariantCulture)+"-";
                string tail="/"+size.ToString(CultureInfo.InvariantCulture);
                long last;
                if(range==null || range.Length<=head.Length+tail.Length ||
                   !range.StartsWith(head,StringComparison.OrdinalIgnoreCase) ||
                   !range.EndsWith(tail,StringComparison.Ordinal) ||
                   !long.TryParse(range.Substring(head.Length,range.Length-head.Length-tail.Length),
                          NumberStyles.None,CultureInfo.InvariantCulture,out last) ||
                   last<start || last>=size)
                    throw new InvalidDataException("这个分卷无法续传，请重新下载");
                end=last+1;
            } else throw new IOException("下载失败 " + (int)status);
            if(length>=0 && length!=end-start)
                throw new InvalidDataException("分卷大小不符，请改用发行页中的离线分卷");
            return end;
        }
        void Download(Record part,string partial,long done,int which) {
            SafePaths.PrivatePartial(partial,part.Size);
            string url=Page+"/download/v"+catalog.Version+"/"+Uri.EscapeDataString(part.Name);
            int failures=0;
            while(Existing(partial)<part.Size) {
                stop.ThrowIfCancellationRequested();
                long offset=Existing(partial);
                var request=(HttpWebRequest)WebRequest.Create(url);
                request.UserAgent="EquatorRunSetup/"+catalog.Version;
                request.AllowAutoRedirect=true;
                request.AutomaticDecompression=DecompressionMethods.None;
                request.Timeout=30000;
                request.ReadWriteTimeout=30000;
                if(offset>0) request.AddRange(offset);
                try {
                    using(stop.Register(request.Abort))
                    using(var response=(HttpWebResponse)request.GetResponse()) {
                        if(response.ResponseUri.Scheme!=Uri.UriSchemeHttps)throw new InvalidDataException("下载地址不安全");
                        long expected=Bounds(response.StatusCode,response.Headers[HttpResponseHeader.ContentRange],
                                               response.ContentLength,part.Size,ref offset);
                        SafePaths.Ordinary(partial);
                        if(offset==0 && File.Exists(partial))File.Delete(partial);
                        using(Stream input=response.GetResponseStream())
                        using(var file=new FileStream(partial,offset==0?FileMode.CreateNew:FileMode.Append,FileAccess.Write,FileShare.Read,131072)) {
                            if(file.Length!=offset)throw new IOException("下载缓存已被修改");
                            byte[] data=new byte[131072];
                            int n;
                            while((n=input.Read(data,0,data.Length))>0) {
                                stop.ThrowIfCancellationRequested();
                                if(file.Position+n>expected)throw new InvalidDataException("分卷超过清单标明的大小");
                                file.Write(data,0,n);
                                progress(1,"下载分卷  "+which+" / "+catalog.Parts.Count,done+file.Position,catalog.Packed);
                            }
                            if(file.Position!=expected)throw new EndOfStreamException("未收到完整分段");
                            failures=0;
                        }
                    }
                } catch(Exception e) {
                    stop.ThrowIfCancellationRequested();
                    if(e is InvalidDataException || (!(e is WebException) && !(e is IOException)) || ++failures>4)
                        throw new IOException("分卷 "+which+" 下载中断，点「继续」重试，也可把离线分卷放到安装器旁", e);
                    progress(5,"连接中断，正在重试  "+failures+"/4",done+Existing(partial),catalog.Packed);
                    if(stop.WaitHandle.WaitOne(1200*failures))stop.ThrowIfCancellationRequested();
                }
            }
        }
        string GetPart(Record part,string cache,long done,int which) {
            var nearby=Catalog.PathUnder(source,part.Name);
            bool local=File.Exists(nearby);
            if(offline&&!local)throw new FileNotFoundException("缺少离线文件 "+part.Name);
            var path=local?nearby:Catalog.PathUnder(cache,part.Name+".partial");
            if(!local)Download(part,path,done,which);
            if(!reader.Matches(path,part,n=>progress(2,"校验分卷  "+which+" / "+catalog.Parts.Count,done+n,catalog.Packed))) {
                if(!local) {
                    CheckFolder(path);
                    File.Delete(path);
                    throw new InvalidDataException("分卷 "+which+" 校验失败，点「继续」重新下载该卷");
                }
                throw new InvalidDataException("请重新下载 "+part.Name);
            }
            return path;
        }
        internal void Run() {
            if(!Environment.Is64BitOperatingSystem)throw new PlatformNotSupportedException("需要 64 位 Windows");
            if(root.Length>138 || root==Path.GetPathRoot(root))
                throw new IOException("请选择路径较短的游戏目录");
            var parent=Directory.GetParent(root);
            if(parent==null)throw new IOException("无效的游戏目录");
            if(Directory.Exists(root)) {
                CheckFolder(root);
                if(File.Exists(Catalog.PathUnder(root,Catalog.Exe))) {
                    bool upgrade=!offline && SafePaths.LooksLike(root) && (NeedsUpdate(catalog,root) ||
                        Directory.Exists(Path.Combine(root,".equator-update")));
                    if(upgrade)Upgrade();
                    reader.Verify(root,(n,s)=>progress(upgrade?11:4,"校验已安装的游戏",n,catalog.Unpacked));
                    return;
                }
                if(Directory.EnumerateFileSystemEntries(root).Any())
                    throw new IOException("文件夹里已有其他文件，请选择空目录");
            }
            Directory.CreateDirectory(parent.FullName);
            var cache=Catalog.PathUnder(parent.FullName,".equator-download-"+catalog.Version);
            var staging=Catalog.PathUnder(parent.FullName,".eq-unpack-"+Guid.NewGuid().ToString("N"));
            if(Directory.Exists(cache))CheckFolder(cache);
            long required=catalog.Unpacked+134217728L;
            foreach(Record p in catalog.Parts) {
                if(!File.Exists(Catalog.PathUnder(source,p.Name)))
                    required+=Math.Max(0,p.Size-Existing(Catalog.PathUnder(cache,p.Name+".partial")));
            }
            CheckSpace(parent.FullName,required);
            var archives=new List<string>();
            if(!offline)Directory.CreateDirectory(cache);
            long done=0;
            int which=0;
            foreach(Record part in catalog.Parts) {
                stop.ThrowIfCancellationRequested();
                archives.Add(GetPart(part,cache,done,++which));
                done+=part.Size;
                progress(2,"分卷已校验  "+which+" / "+catalog.Parts.Count,done,catalog.Packed);
            }
            if(Directory.Exists(staging))throw new IOException("临时目录已被占用，请重试");
            Directory.CreateDirectory(staging);
            CheckFolder(staging);
            bool installed=false;
            try {
                reader.Expand(archives,staging,(n,s)=>progress(3,"解压并校验游戏文件",n,catalog.Unpacked));
                stop.ThrowIfCancellationRequested();
                if(Directory.Exists(root)) {
                    // An explicitly chosen empty directory, never a game or save.
                    CheckFolder(root);
                    Directory.Delete(root,false);
                }
                Directory.Move(staging,root);
                installed=true;
            } finally {
                if(!installed && Directory.Exists(staging)) {
                    CheckFolder(staging);
                    Directory.Delete(staging,true);
                }
            }
            if(!offline)try {
                foreach(Record part in catalog.Parts) {
                    var cached=Catalog.PathUnder(cache,part.Name+".partial");
                    if(archives.Contains(cached) && File.Exists(cached)) {CheckFolder(cached);File.Delete(cached);}
                }
                if(!Directory.EnumerateFileSystemEntries(cache).Any())Directory.Delete(cache,false);
            }catch(IOException){}catch(UnauthorizedAccessException){}
        }
    }
}

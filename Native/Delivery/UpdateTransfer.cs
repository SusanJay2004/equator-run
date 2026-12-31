using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace EquatorRun {
    // Exactly one operation per installation. Neither a timer nor a service
    // survives the launcher. A second invocation during play makes no request.
    internal sealed class UpdateTransfer : IDisposable {
        internal readonly string Root, Cache;
        internal readonly bool Busy;
        internal UpdateChannel Channel {get;private set;}
        internal UpdateRoute Route {get;private set;}
        readonly Mutex gate;
        readonly bool locked;
        internal const string AssetPage="https://github.com/SusanJay2004/equator-run/releases/";

        internal UpdateTransfer(string folder) {
            Root=SafePaths.Root(folder);
            Cache=Path.Combine(Root,".equator-update");
            string key=UpdateChannel.Digest(Encoding.UTF8.GetBytes(Root.ToUpperInvariant()));
            gate=new Mutex(false,@"Local\EquatorRun-Update-"+key);
            try {locked=gate.WaitOne(0);}
            catch(AbandonedMutexException){locked=true;}
            Busy=!locked || Playing(Root);
        }

        public void Dispose() {
            if(locked)gate.ReleaseMutex();
            gate.Close();
        }

        internal static bool Playing(string root) {
            string game=Catalog.PathUnder(root,UpdateChannel.Game);
            foreach(Process process in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(game))) {
                using(process) {
                    try {
                        if(!process.HasExited && String.Equals(process.MainModule.FileName,game,StringComparison.OrdinalIgnoreCase))
                            return true;
                    } catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){return true;}
                }
            }
            return false;
        }

        internal void Recover() {
            if(Busy)throw new IOException("游戏正在运行，请在退出后更新");
            InstallDelta.Recover(Root,Cache);
        }

        static Uri Asset(string version,string name) {
#if UPDATE_QA
            string origin=Environment.GetEnvironmentVariable("EQUATOR_TEST_ORIGIN");
            if(!String.IsNullOrEmpty(origin)) {
                var test=new Uri(new Uri(origin),name);
                if(test.IsLoopback && test.Scheme=="http")return test;
                throw new InvalidOperationException("QA origin must be local");
            }
#endif
            return new Uri(AssetPage+(version==null?"latest/download/":"download/v"+version+"/")+name);
        }

        static HttpWebRequest Request(Uri url,int timeout) {
            var q=(HttpWebRequest)WebRequest.Create(url);
            q.UserAgent="EquatorRun-Windows/8";
            q.Timeout=q.ReadWriteTimeout=timeout;
            q.AllowAutoRedirect=true;
            q.MaximumAutomaticRedirections=5;
            q.AutomaticDecompression=DecompressionMethods.None;
            q.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.BypassCache);
            q.KeepAlive=false;
            return q;
        }

        static HttpWebResponse Open(HttpWebRequest request) {
            var response=(HttpWebResponse)request.GetResponse();
            if(request.RequestUri.Scheme=="https" && response.ResponseUri.Scheme!="https") {
                response.Close();
                throw new InvalidDataException("更新连接不安全");
            }
            return response;
        }

        static byte[] Fetch(HttpWebRequest request) {
            using(var reply=Open(request))
            using(var source=reply.GetResponseStream())
            using(var dest=new MemoryStream()) {
                if(reply.StatusCode!=HttpStatusCode.OK || reply.ContentLength>UpdateChannel.MaxBytes)
                    throw new InvalidDataException("更新清单无效");
                var buf=new byte[8192];
                int n;
                while((n=source.Read(buf,0,buf.Length))!=0) {
                    UpdateChannel.Require(dest.Length+n<=UpdateChannel.MaxBytes);
                    dest.Write(buf,0,n);
                }
                return dest.ToArray();
            }
        }

        // Bound DNS lookup, proxy auto-detection and reads together. Never
        // keep an offline player in the launcher for the OS network timeout.
        static byte[] Discover(string version,bool quick) {
            int timeout=quick?4800:24000;
            var request=Request(Asset(version,UpdateChannel.Name),timeout);
            var task=Task.Factory.StartNew(()=>Fetch(request),CancellationToken.None,
                TaskCreationOptions.None,TaskScheduler.Default);
            try {
                if(!task.Wait(timeout)) {
                    request.Abort();
                    throw new TimeoutException("检查更新超时");
                }
                return task.Result;
            }catch(AggregateException e){throw e.GetBaseException();}
        }

        internal bool CheckForUpdate(bool quick,string version=null) {
            if(Busy)throw new IOException("游戏正在运行");
            if(!SafePaths.LooksLike(Root))throw new IOException("请选择包含 Equator.exe 的游戏目录");
            var channel=Channel=new UpdateChannel(Discover(version,quick));
            if(version!=null && channel.Target!=version)throw new InvalidDataException("更新版本不匹配");
            string launcher=SafePaths.FileSha(SafePaths.Under(Root,Catalog.Exe));
            string script=SafePaths.FileSha(SafePaths.Under(Root,UpdateChannel.Script));
            if(channel.LauncherSha==launcher && channel.ScriptSha==script)return false;
            Route=channel.Routes.SingleOrDefault(r=>r.ScriptSha==script && r.LauncherSha==launcher);
            if(Route==null)throw new InvalidDataException("本机版本没有对应的增量包，已保留现有文件");
            return true;
        }

        static string Partial(string cache,Record part) {
            return SafePaths.Under(cache,part.Name+".partial");
        }
        static long Have(string file) {
            return File.Exists(file)?new FileInfo(file).Length:0;
        }

        void GetPart(Record part,string path,long done,CancellationToken stop,Action<int,string,long,long> progress) {
            SafePaths.PrivatePartial(path,part.Size);
            long start=Have(path);
            if(start==part.Size && SafePaths.Matches(path,part))return;
            if(start>=part.Size) {File.Delete(path);start=0;}
            var buffer=new byte[262144];
            int failures=0;
            while(start<part.Size) {
                stop.ThrowIfCancellationRequested();
                try {
                    var request=Request(Asset(Channel.Target,part.Name),30000);
                    if(start>0)request.AddRange(start);
                    using(stop.Register(request.Abort))
                    using(var response=Open(request)) {
                        long end=Installer.Bounds(response.StatusCode,response.Headers["Content-Range"],
                            response.ContentLength,part.Size,ref start);
                        SafePaths.Ordinary(path);
                        if(start==0 && File.Exists(path))File.Delete(path);
                        using(var file=new FileStream(path,start==0?FileMode.CreateNew:FileMode.Append,FileAccess.Write,FileShare.None,262144))
                        using(var data=response.GetResponseStream()) {
                            if(file.Length!=start)throw new IOException("下载缓存已被修改");
                            while(start<end) {
                                stop.ThrowIfCancellationRequested();
                                int n=data.Read(buffer,0,(int)Math.Min(buffer.Length,end-start));
                                if(n<=0)throw new EndOfStreamException("下载已中断，下次启动时续传");
                                file.Write(buffer,0,n);
                                start+=n;
                                progress(1,"下载更新",done+start,Route.Download);
                            }
                            if(data.ReadByte()!=-1)throw new InvalidDataException("下载数据超出预期");
                            file.Flush(true);
                        }
                    }
                    failures=0;
                } catch(Exception e) {
                    stop.ThrowIfCancellationRequested();
                    if(e is InvalidDataException || (!(e is WebException) && !(e is IOException)) || ++failures>3)
                        throw;
                    var error=e as WebException;
                    if(error!=null && error.Response!=null)error.Response.Close();
                    start=Have(path);
                    if(start>part.Size)throw new InvalidDataException("下载缓存超出预期");
                    progress(1,"连接中断，正在续传  "+failures+" / 3",done+start,Route.Download);
                    if(stop.WaitHandle.WaitOne(failures*800))stop.ThrowIfCancellationRequested();
                }
            }
            stop.ThrowIfCancellationRequested();
            if(!SafePaths.Matches(path,part)) {
                File.Delete(path);
                throw new InvalidDataException("补丁校验失败，原游戏未改动");
            }
        }

        internal void Run(CancellationToken stop,Action<int,string,long,long> progress) {
            if(Busy || Playing(Root))throw new IOException("当前游戏正在运行");
            if(Route==null)throw new InvalidOperationException("没有待应用的更新");
            SafePaths.Ordinary(Cache);
            if(File.Exists(Path.Combine(Cache,InstallDelta.Done)) || File.Exists(Path.Combine(Cache,InstallDelta.Pending)))
                throw new IOException("上一次更新尚未完成");
            Directory.CreateDirectory(Cache);
            SafePaths.Ordinary(Cache);
            long need=Route.Stage+(144L<<20);
            foreach(var p in Route.Parts)need+=Math.Max(0,p.Size-Have(Partial(Cache,p)));
            var drive=new DriveInfo(Path.GetPathRoot(Root));
            if(drive.AvailableFreeSpace<need)
                throw new IOException("更新空间不足，还需要 "+Installer.Volume(need-drive.AvailableFreeSpace));
            var parts=new List<string>();
            long done=0;
            foreach(var p in Route.Parts) {
                string path=Partial(Cache,p);
                GetPart(p,path,done,stop,progress);
                done+=p.Size;
                parts.Add(path);
                progress(1,"更新包已校验",done,Route.Download);
            }
            InstallDelta.Apply(Root,Cache,Channel,Route,parts,stop,progress);
            progress(4,"已更新到 v"+Channel.Target,1,1);
        }
    }
}

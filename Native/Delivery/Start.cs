using System;
using System.IO;
using System.Collections.Generic;
using System.Text;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

namespace EquatorRun {
    internal static class LaunchRequirements {
        // Match the v14.44 toolchain used by the release. Check the x64
        // system copies as data, without loading a DLL or changing Windows.
        internal static bool NeedsUpdate(Version found) {
            return found==null || found<new Version(14,44,0,0);
        }
        internal static string Probe(Func<string,Version> inspect) {
            foreach(string file in new[]{"vcruntime140.dll","vcruntime140_1.dll","msvcp140.dll"})
                if(NeedsUpdate(inspect(file)))return file;
            return null;
        }
        internal static string Missing() {
            return Probe(delegate(string name) {
                try {
                    string path=Path.Combine(Environment.SystemDirectory,name);
                    if(!File.Exists(path))return null;
                    var file=System.Diagnostics.FileVersionInfo.GetVersionInfo(path);
                    return new Version(file.FileMajorPart,file.FileMinorPart,file.FileBuildPart,file.FilePrivatePart);
                } catch(IOException){return null;} catch(UnauthorizedAccessException){return null;}
            });
        }
    }
    // Keep verification inside the part's share of the download phase.
    // Local or resumed volumes must not skew the transfer rate.
    internal sealed class InstallMeter {
        float bar;
        long last=-1,bytes;
        double rate;
        internal float Fraction(int stage,long done,long total) {
            float part=total<=0?0:Math.Min(1,Math.Max(0,(float)((double)done/total)));
            float p=stage==4?part:stage==3?.72f+.28f*part:.72f*part;
            if(stage>=6)p=stage==6?0:stage==7?.5f*part:stage==8?.5f+.12f*part:
                stage==9?.62f+.19f*part:stage==10?.81f+.04f*part:.85f+.15f*part;
            return bar=Math.Max(bar,p);
        }
        internal string Speed(int stage,long done,long now) {
            if(stage!=1) {last=-1;rate=0;return "";}
            if(last<0 || done<bytes) {last=now;bytes=done;rate=0;return "";}
            long span=now-last;
            if(span>=600) {
                double sample=1000.0*(done-bytes)/span;
                rate=rate==0?sample:rate*.67+sample*.33;
                last=now;bytes=done;
            }
            if(rate<1024)return "";
            return rate<1048576?(rate/1024.0).ToString("0")+" KiB/s":(rate/1048576.0).ToString("0.0")+" MiB/s";
        }
    }

    // The slots follow IShellLinkW in shobjidl_core.h. Persist links through
    // the Windows Shell, which supports a Unicode path and working directory.
    [ComImport,Guid("00021401-0000-0000-C000-000000000046")]
    internal class ShellLink {}
    [ComImport,Guid("000214F9-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface ILink {
        void GetPath([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder path,int count,IntPtr data,int flags);
        void GetIDList(out IntPtr list);
        void SetIDList(IntPtr list);
        void GetDescription([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder text,int count);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)]string text);
        void GetWorkingDirectory([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder text,int count);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)]string text);
        void GetArguments([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder text,int count);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)]string text);
        void GetHotkey(out short key);
        void SetHotkey(short key);
        void GetShowCmd(out int mode);
        void SetShowCmd(int mode);
        void GetIconLocation([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder text,int count,out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)]string text,int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)]string text,int reserved);
        void Resolve(IntPtr window,int flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)]string path);
    }

    internal static class Shortcut {
        internal static HashSet<string> Installed() {
            var locations=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var desk=Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            foreach(var leaf in new[]{"赤道 2070.lnk","赤道 2070 · DX11.lnk","Equator Run 2070.lnk"}) {
                string path=Path.Combine(desk,leaf);
                if(!File.Exists(path))continue;
                ILink link=null;
                try {
                    link=(ILink)new ShellLink();
                    ((IPersistFile)link).Load(path,0);
                    var target=new StringBuilder(520);
                    link.GetPath(target,target.Capacity,IntPtr.Zero,4);
                    string exe=target.ToString();
                    if(!String.Equals(Path.GetFileName(exe),Catalog.Exe,StringComparison.OrdinalIgnoreCase))continue;
                    string dir=Path.GetDirectoryName(exe);
                    if(SafePaths.LooksLike(dir))locations.Add(Path.GetFullPath(dir));
                }catch(Exception){}finally{if(link!=null)Marshal.FinalReleaseComObject(link);}
            }
            return locations;
        }
        static string Option(bool compatible) {return compatible?"-dx11":"";}
        internal static string Write(string destination,string root,bool compatible) {
            var exe=Catalog.PathUnder(root,Catalog.Exe);
            if(!File.Exists(exe))throw new FileNotFoundException("未找到 Equator.exe");
            if(String.IsNullOrEmpty(destination)||!Directory.Exists(destination))throw new IOException("未找到桌面文件夹");
            var path=Path.Combine(destination,compatible?"赤道 2070 · DX11.lnk":"赤道 2070.lnk");
            if(File.Exists(path)||Directory.Exists(path))
                throw new IOException("桌面已有同名快捷方式，已保留");
            var temp=Path.Combine(destination,".eq-"+Guid.NewGuid().ToString("N")+".lnk");
            var link=(ILink)new ShellLink();
            bool saved=false;
            try {
                link.SetPath(exe);
                link.SetWorkingDirectory(root);
                link.SetDescription(compatible?"赤道 2070 · DX11 兼容启动":"赤道 2070 · EQUATOR RUN");
                link.SetArguments(Option(compatible));
                link.SetIconLocation(exe,0);
                link.SetShowCmd(1);
                ((IPersistFile)link).Save(temp,true);
                saved=true;
                File.Move(temp,path);
                saved=false;
                return path;
            } finally {
                Marshal.FinalReleaseComObject(link);
                if(saved && File.Exists(temp))File.Delete(temp);
            }
        }
#if SETUP_QA
        internal static void CheckTarget(string file,string root,bool compatible) {
            var link=(ILink)new ShellLink();
            try {
                ((IPersistFile)link).Load(file,0);
                var path=new StringBuilder(520);
                var cwd=new StringBuilder(520);
                var args=new StringBuilder(520);
                link.GetPath(path,path.Capacity,IntPtr.Zero,0);
                link.GetArguments(args,args.Capacity);
                link.GetWorkingDirectory(cwd,cwd.Capacity);
                if(!String.Equals(path.ToString(),Catalog.PathUnder(root,Catalog.Exe),StringComparison.OrdinalIgnoreCase)
                   ||args.ToString()!=Option(compatible)
                   ||!String.Equals(cwd.ToString(),root,StringComparison.OrdinalIgnoreCase))
                    throw new Exception("Shortcut target "+path+" in "+cwd+" "+args);
            } finally {Marshal.FinalReleaseComObject(link);}
        }
#endif
    }
}

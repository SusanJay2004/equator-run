using System;
using System.Net;
using System.IO;

namespace EquatorRun {
    internal static class RangeChecks {
        internal static void Run(string scratch) {
            if(!LaunchRequirements.NeedsUpdate(null)
                || !LaunchRequirements.NeedsUpdate(new Version(14,38,33135,0))
                || LaunchRequirements.NeedsUpdate(new Version(14,44,35230,0))
                || LaunchRequirements.NeedsUpdate(new Version(14,52,37029,0)))
                throw new Exception("runtime prerequisite version");
            if(LaunchRequirements.Probe(name=>new Version(14,52,37029,0))!=null
               || LaunchRequirements.Probe(name=>name=="msvcp140.dll"?null:new Version(14,51,1,0))!="msvcp140.dll"
               || LaunchRequirements.Probe(name=>name=="vcruntime140_1.dll"?new Version(14,38):new Version(14,51,1,0))!="vcruntime140_1.dll")
                throw new Exception("runtime file diagnosis");
            var bar=new InstallMeter();
            float last=0;
            foreach(var item in new []{new[]{1,3,10},new[]{2,0,10},new[]{2,3,10},new[]{1,5,10},new[]{2,5,10},
                new[]{1,10,10},new[]{2,10,10},new[]{3,1,500},new[]{3,150,500},new[]{3,500,500}}) {
                float result=bar.Fraction(item[0],item[1],item[2]);
                if(result<last || result>1 || (result==1 && item[1]!=500))throw new Exception("non-monotone progress");
                last=result;
            }
            if(last!=1f || Math.Abs(new InstallMeter().Fraction(4,47,100)-.47f)>.001)
                throw new Exception("installed checks use the full bar");
            var meter=new InstallMeter();
            if(meter.Speed(1,209715200,1)!="" || meter.Speed(1,211812352,1001).Length<3 ||
               meter.Speed(2,999999999,1002)!="" || meter.Speed(1,5000000000L,1088)!="")
                throw new Exception("local volumes counted as network bytes");
            var root=Path.Combine(scratch,"Win64");
            // The default location can already hold a complete previous release.
            // A lone launcher is not a game. A valid legacy installation
            // can be offered in place, subject to the signed patch check.
            var manifest=new Catalog();
            var old=Path.Combine(scratch,"Equator Run 2070");
            var side=old+" ("+manifest.Version+")";
            if(Installer.Destination(manifest,scratch)!=old)throw new Exception("first install path");
            Directory.CreateDirectory(old);
            File.WriteAllText(Path.Combine(old,Catalog.Exe),"previous");
            if(Installer.Destination(manifest,scratch)!=side || Directory.Exists(side))
                throw new Exception("offer another location without creating it");
            if(File.ReadAllText(Path.Combine(old,Catalog.Exe))!="previous")
                throw new Exception("changed an older install");
            Directory.CreateDirectory(side);
            File.WriteAllText(Path.Combine(side,"keep.txt"),"unrelated");
            if(Installer.Destination(manifest,scratch)==side)
                throw new Exception("occupied alternate");
            File.Copy(Path.Combine(root,Catalog.Exe),Path.Combine(old,Catalog.Exe),true);
            var js=Path.Combine("Equator","Content","Runtime","equator.cjs");
            Directory.CreateDirectory(Path.GetDirectoryName(Path.Combine(old,js)));
            File.Copy(Path.Combine(root,js),Path.Combine(old,js));
            if(Installer.Destination(manifest,scratch)!=old)
                throw new Exception("same version must use full verification");
            File.WriteAllText(Path.Combine(old,js),"1.0.0");
            if(Installer.Destination(manifest,scratch)==old)
                throw new Exception("partial game without the native executable");
            var game=Catalog.PathUnder(old,UpdateChannel.Game);
            Directory.CreateDirectory(Path.GetDirectoryName(game));
            File.WriteAllText(game,"native");
            if(Installer.Destination(manifest,scratch)!=old || !Installer.NeedsUpdate(manifest,old))
                throw new Exception("existing installation needs an upgrade instead of a sibling");
            if(File.ReadAllText(Path.Combine(old,js))!="1.0.0")
                throw new Exception("finder changed existing files");
            var upgrading=new InstallMeter();
            float floor=0;
            foreach(int stage in new[]{6,7,8,9,10,11}) {
                for(int i=0;i<=10;i++){
                    float p=upgrading.Fraction(stage,i,10);
                    if(p<floor || p>1 || (stage<11 && p==1))throw new Exception("early update completion");
                    floor=p;
                }
            }
            if(floor!=1)throw new Exception("final verification must fill the bar");
            var folder=Path.Combine(scratch,"赤道 2070");
            Directory.CreateDirectory(folder);
            foreach(bool legacy in new[]{false,true}){
                var link=Shortcut.Write(folder,root,legacy);
                Shortcut.CheckTarget(link,root,legacy);
                try {
                    Shortcut.Write(folder,root,legacy);
                    throw new Exception("overwrote existing link");
                } catch(IOException) { }
                Shortcut.CheckTarget(link,root,legacy);
            }
            try {
                Shortcut.Write(folder,scratch,false);
                throw new Exception("missing game");
            } catch(FileNotFoundException) { }
            long start=3072;
            if(Installer.Bounds(HttpStatusCode.OK,null,6000,6000,ref start)!=6000 || start!=0)
                throw new Exception("Server ignored range");
            start=182;
            if(Installer.Bounds(HttpStatusCode.PartialContent,"bytes 182-287/6000",106,6000,ref start)!=288 || start!=182)
                throw new Exception("Short partial slice");
            start=288;
            if(Installer.Bounds(HttpStatusCode.PartialContent,"bytes 288-5999/6000",-1,6000,ref start)!=6000 || start!=288)
                throw new Exception("Last slice");
            foreach(var item in new string[]{null,"","bytes 20-299/6000","bytes 288-300/600","bytes 288-287/6000",
                "bytes 288-6000/6000","bytes 288-xxx/6000","bytes 288-589/*","bytes 288-9223372036854775807/6000",
                "bytes 288-322/6000,419-448/6000","bytes 288-00000000311/6000 !"}) {
                try { Installer.Bounds(HttpStatusCode.PartialContent,item,-1,6000,ref start); }
                catch(InvalidDataException) { continue; }
                throw new Exception("Range accepted "+item);
            }
            try { Installer.Bounds(HttpStatusCode.PartialContent,"bytes 288-589/6000",301,6000,ref start); }
            catch(InvalidDataException) { return; }
            throw new Exception("Incorrect size accepted");
        }
    }
}

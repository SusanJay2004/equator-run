using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace EquatorRun {
    // The network supplies only data. Verify the complete byte string before
    // reading any version, name, size, redirect target or patch instructions.
    internal sealed class UpdateChannel {
        public const string Name="EquatorRun-Windows.channel";
        public const string Script="Equator/Content/Runtime/equator.cjs";
        public const string Game="Equator/Binaries/Win64/Equator-Win64-Shipping.exe";
        public const int MaxBytes=262144, MaxRecipe=48*1024*1024;
        public static readonly Encoding Strict=new UTF8Encoding(false,true);
        public readonly byte[] Signed;
        public readonly string Target, ScriptSha, LauncherSha;
        public readonly List<UpdateRoute> Routes=new List<UpdateRoute>();

        internal static void Require(bool condition) {
            if(!condition)throw new InvalidDataException("更新清单无效，已停止更新");
        }

        internal static string Sha(string s) {
            Require(Regex.IsMatch(s,@"\A[0-9a-f]{64}\z",RegexOptions.CultureInvariant));
            return s;
        }

        internal static long Number(string s,long max) {
            long n;
            Require(Int64.TryParse(s,NumberStyles.None,CultureInfo.InvariantCulture,out n) && n>=0 && n<=max);
            return n;
        }

        internal static string Digest(byte[] data) {
            using(var sha=new SHA256CryptoServiceProvider())return Catalog.Digest(sha.ComputeHash(data));
        }

        internal static string[] Row(string line,int count,string kind) {
            var a=line.Split('\t');
            Require(a.Length==count && a[0]==kind);
            return a;
        }

        static Version ReadVersion(string value) {
            Version v;
            Require(Version.TryParse(value,out v) && v.Build>=0 && v.Revision<0 && v.ToString(3)==value);
            return v;
        }

        internal UpdateChannel(byte[] signed) {
            Require(signed.Length>32 && signed.Length<=MaxBytes && signed[signed.Length-1]==10);
            Signed=signed;
            int split=Array.LastIndexOf(signed,(byte)10,signed.Length-2)+1;
            Require(split>0);
            var last=Strict.GetString(signed,split,signed.Length-1-split);
            byte[] signature=Convert.FromBase64String(Row(last,2,"signature")[1]);
            var provider=new CspParameters(24);
            provider.Flags=CspProviderFlags.CreateEphemeralKey;
            using(var rsa=new RSACryptoServiceProvider(provider))
            using(var key=new StreamReader(Catalog.Resource("ReleaseKey.xml"))) {
                rsa.PersistKeyInCsp=false;
                rsa.FromXmlString(key.ReadToEnd());
                byte[] data=new byte[split];
                Buffer.BlockCopy(signed,0,data,0,split);
                if(rsa.KeySize<3072 || !rsa.VerifyData(data,CryptoConfig.MapNameToOID("SHA256"),signature))
                    throw new InvalidDataException("更新签名不匹配，已保留本机版本");
            }
            using(var input=new StringReader(Strict.GetString(signed,0,split))) {
                var h=Row(input.ReadLine(),4,"EQR1");
                var to=ReadVersion(Target=h[1]);
                ScriptSha=Sha(h[2]);
                LauncherSha=Sha(h[3]);
                string line;
                while((line=input.ReadLine())!=null) {
                    var a=Row(line,7,"base");
                    Require(ReadVersion(a[1])<to && !Routes.Any(x=>x.From==a[1]));
                    var path=new UpdateRoute {From=a[1],ScriptSha=Sha(a[2]),LauncherSha=Sha(a[3]),
                        RecipeSha=Sha(a[4]),Stage=Number(a[5],128L<<30)};
                    int parts=(int)Number(a[6],999);
                    Require(parts>0);
                    for(int j=1;j<=parts;++j) {
                        var f=Row(input.ReadLine(),4,"part");
                        var file=new Record {Size=Number(f[1],512L<<20),Sha=Sha(f[2]),Name=f[3]};
                        string name="EquatorRun-"+Target+"-from-"+path.From+".eqd."+j.ToString("000",CultureInfo.InvariantCulture);
                        Require(file.Name==name && file.Size>0);
                        path.Parts.Add(file);
                        path.Download+=file.Size;
                    }
                    Routes.Add(path);
                }
                Require(Routes.Count>0);
            }
        }
    }

    internal sealed class UpdateRoute {
        public string From, ScriptSha, LauncherSha, RecipeSha;
        public long Stage, Download;
        public readonly List<Record> Parts=new List<Record>();
    }

    internal static class SafePaths {
        static readonly HashSet<string> Reserved=new HashSet<string>(
            new[]{"Saved","SaveGames","Logs","Crashes","Screenshots","Intermediate",
                  "DerivedDataCache","DebugFiles",".equator-update"},StringComparer.OrdinalIgnoreCase);
        static readonly Regex Device=new Regex(@"^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(?:\.|$)",
            RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);

        internal static void Ordinary(string path) {
            try {
                if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)
                    throw new IOException("更新路径包含链接，请检查安装目录");
            } catch(FileNotFoundException){} catch(DirectoryNotFoundException){}
        }

        internal static string Root(string folder) {
            string result=Path.GetFullPath(folder).TrimEnd('\\');
            if(!Directory.Exists(result) || result.Length>150 || result.Length<4 || result[1]!=':')
                throw new IOException("请使用本机的游戏目录");
            for(var d=new DirectoryInfo(result);d!=null;d=d.Parent)Ordinary(d.FullName);
            return result;
        }

        // Validate every component, including a junction in an otherwise
        // regular installation. Never accept a device, stream or save path.
        internal static string Under(string root,string relative) {
            UpdateChannel.Require(relative.Length>0 && relative.Length<=224);
            string path=root;
            foreach(string part in relative.Split('/')) {
                if(part.Length==0 || part.IndexOfAny(Path.GetInvalidFileNameChars())>=0 ||
                   part.EndsWith(".") || part.EndsWith(" ") || Device.IsMatch(part) || Reserved.Contains(part))
                    throw new InvalidDataException("更新路径无效");
                path=Path.Combine(path,part);
                Ordinary(path);
            }
            return path;
        }

        internal static string FileSha(string path) {
            Ordinary(path);
            using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete,262144,FileOptions.SequentialScan))
            using(var sha=new SHA256CryptoServiceProvider())return Catalog.Digest(sha.ComputeHash(file));
        }

        // A resumable cache is not trusted as a writable handle. Keep its
        // bytes, but replace the directory entry before appending. If the
        // original was a hard link the other file stays untouched.
        internal static void PrivatePartial(string path,long size) {
            Ordinary(path);
            string copy=path+".copying";
            Ordinary(copy);
            if(File.Exists(copy))File.Delete(copy);
            if(!File.Exists(path))return;
            long start=new FileInfo(path).Length;
            if(start==0 || start>size) { File.Delete(path);return; }
            if(start==size)return;
            try {
                File.Copy(path,copy,false);
                File.Replace(copy,path,null,true);
            } finally {
                if(File.Exists(copy))File.Delete(copy);
            }
        }

        internal static bool Matches(string file,Record r) {
            return File.Exists(file) && new FileInfo(file).Length==r.Size && FileSha(file)==r.Sha;
        }

        internal static bool LooksLike(string root) {
            try {
                if(!Directory.Exists(root))return false;
                root=Root(root);
                return File.Exists(Under(root,Catalog.Exe)) && File.Exists(Under(root,ScriptName)) &&
                    File.Exists(Under(root,UpdateChannel.Game));
            }catch(Exception){return false;}
        }
        const string ScriptName=UpdateChannel.Script;
    }
}

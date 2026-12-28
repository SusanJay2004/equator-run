using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

namespace EquatorRun {
    internal static class Program {
        [STAThread]
        static int Main(string[] args) {
            try {
                ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
                Catalog catalog=new Catalog();
                if(args.Length==2 && (args[0]=="--unpack" || args[0]=="--install")) {
                    new Installer(catalog,args[1],args[0]=="--unpack",CancellationToken.None,(i,s,n,m)=>{}).Run();
                    return 0;
                }
                if(args.Length==2 && args[0]=="--verify") {
                    new Archive(catalog,CancellationToken.None).Verify(Path.GetFullPath(args[1]),(n,s)=>{});
                    return 0;
                }
#if SETUP_QA
                if(args.Length==2 && args[0]=="--range-checks") {
                    RangeChecks.Run(args[1]);return 0;
                }
#endif
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using(Window form=new Window(catalog)) {
#if SETUP_QA
                    if(args.Length==2 && args[0]=="--preview") {
                        form.Preview(args[1]);return 0;
                    }
#endif
                    if(args.Length!=0)return 2;
                    Application.Run(form);
                }
                return 0;
            }catch(Exception ex) {
                if(args.Length>0) {
                    Console.Error.WriteLine(ex);
                    return 1;
                }
                MessageBox.Show(ex.Message,"赤道 2070",MessageBoxButtons.OK,MessageBoxIcon.Error);
                return 1;
            }
        }
    }
}

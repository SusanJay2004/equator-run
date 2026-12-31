using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace EquatorRun {
    internal static class GameStart {
        static string ChooseFolder(string beside) {
            if(SafePaths.LooksLike(beside))return beside;
            var entries=Shortcut.Installed();
            if(entries.Count==1)return entries.First();
            var local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            foreach(string parent in new[]{@"D:\Games",local,@"C:\Games"}) {
                try {
                    if(!Directory.Exists(parent))continue;
                    foreach(var d in Directory.EnumerateDirectories(parent,"Equator Run 2070*"))
                        if(SafePaths.LooksLike(d))entries.Add(Path.GetFullPath(d));
                }catch(IOException){}catch(UnauthorizedAccessException){}
            }
            if(entries.Count==1)return entries.First();
            using(var dialog=new FolderBrowserDialog()) {
                dialog.Description="请选择原有的《赤道 2070》文件夹，里面应有 Equator.exe";
                dialog.ShowNewFolderButton=false;
                if(entries.Count!=0)dialog.SelectedPath=entries.First();
                if(dialog.ShowDialog()!=DialogResult.OK)return null;
                return dialog.SelectedPath;
            }
        }

        // Encode one Windows argument without involving a command shell.
        static string Quote(string arg) {
            var result=new StringBuilder("\"");
            int slashes=0;
            foreach(char c in arg) {
                if(c=='\\'){slashes++;continue;}
                if(c=='"')result.Append('\\',slashes*2+1);
                else result.Append('\\',slashes);
                slashes=0;
                result.Append(c);
            }
            return result.Append('\\',slashes*2).Append('"').ToString();
        }

        static void RunGame(string root,string[] args) {
            if(UpdateTransfer.Playing(root))return;
            string game=SafePaths.Under(root,UpdateChannel.Game);
            if(!File.Exists(game))throw new FileNotFoundException("游戏程序不完整，请校验安装目录");
            var info=new ProcessStartInfo(game,String.Join(" ",args.Select(Quote))) {
                UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(game)
            };
            using(var child=Process.Start(info)) {
                if(child==null)throw new IOException("游戏未能启动");
            }
        }

        [STAThread]
        public static int Main(string[] args) {
            bool cli=args.Length==2 && args[0]=="--upgrade";
            try {
                ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                string self=Assembly.GetExecutingAssembly().Location;
                bool normal=!cli && String.Equals(Path.GetFileName(self),Catalog.Exe,StringComparison.OrdinalIgnoreCase);
                string here=Path.GetDirectoryName(self);
                string path=cli?args[1]:normal?here:ChooseFolder(here);
                if(path==null)return 0;
                using(var update=new UpdateTransfer(path)) {
                    // A second shortcut click cannot update files underneath
                    // a running session or another installer's commit.
                    if(update.Busy)return cli?3:0;
                    update.Recover();
                    try {
                        if(update.CheckForUpdate(normal)) {
#if UPDATE_QA
                            var preview=Environment.GetEnvironmentVariable("EQUATOR_TEST_CAPTURE");
                            if(!String.IsNullOrEmpty(preview)) {
                                using(var form=new UpdateWindow(update,true))form.Preview(preview);
                                return 0;
                            }
                            update.Run(CancellationToken.None,(i,s,n,m)=>{});
#else
                            if(cli)update.Run(CancellationToken.None,(i,s,n,m)=>{});
                            else using(var form=new UpdateWindow(update,normal)) {
                                Application.Run(form);
                                if(form.Failure!=null)throw form.Failure;
                                if(form.Deferred && !normal)return 0;
                            }
#endif
                        }
                    } catch(Exception ex) {
                        // A failure before the commit, or after a successful
                        // rollback, leaves a fully playable local version.
                        if(!normal || File.Exists(Path.Combine(update.Cache,InstallDelta.Pending)))throw;
                        Debug.WriteLine(ex.Message);
                    }
                    if(!cli)RunGame(update.Root,args);
                }
                return 0;
            } catch(Exception ex) {
                if(cli){Console.Error.WriteLine(ex.Message);return 1;}
#if UPDATE_QA
                Console.Error.WriteLine(ex);
#else
                MessageBox.Show(ex.Message,"赤道 2070",MessageBoxButtons.OK,MessageBoxIcon.Warning);
#endif
                return 1;
            }
        }
    }

    // This window exists only after a newer, signed release was found.
    internal sealed class UpdateWindow : Form {
        readonly UpdateTransfer update;
        readonly CancellationTokenSource cancel=new CancellationTokenSource();
        readonly Stopwatch tick=Stopwatch.StartNew();
        readonly Panel bar=new Panel(),fill=new Panel();
        readonly Label percent=new Label();
        readonly InstallMeter meter=new InstallMeter();
        readonly Label state=new Label(),amount=new Label();
        readonly Button later=new Button();
        bool finished;
        volatile bool committing;
        long last=-200;
        internal bool Deferred;
        internal Exception Failure;
        static readonly Color Ink=Color.FromArgb(245,249,250), Lime=Color.FromArgb(202,255,70);
        static readonly Color Mint=Color.FromArgb(94,236,229),Muted=Color.FromArgb(157,176,185);
        readonly float scale;

        int Px(int x){return (int)Math.Round(x*scale);}
        void Put(Control c,int x,int y,int w,int h){
            c.SetBounds(Px(x),Px(y),Px(w),Px(h));
        }
        void Caption(Label l,string s,int y,int size,Color color,bool strong=false) {
            Put(l,28,y,468,size>19?47:33);
            l.Text=s;l.ForeColor=color;l.UseMnemonic=false;l.AutoEllipsis=true;
            l.Font=new Font("Microsoft YaHei UI",size*scale,strong?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);
            Controls.Add(l);
        }
        internal UpdateWindow(UpdateTransfer update,bool normal) {
            this.update=update;
            Text="赤道 2070";
            StartPosition=FormStartPosition.CenterScreen;
            BackColor=Color.FromArgb(7,15,20);
            FormBorderStyle=FormBorderStyle.FixedSingle;
            MaximizeBox=false;
            DoubleBuffered=true;
            AutoScaleMode=AutoScaleMode.None;
            Rectangle screen=Screen.PrimaryScreen.WorkingArea;
            using(var g=CreateGraphics())scale=Math.Min(g.DpiX/96,Math.Min((screen.Width-40f)/526,(screen.Height-68f)/286));
            ClientSize=new Size(Px(526),Px(286));
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            Caption(new Label(),"E Q U A T O R   R U N     /     赤道 2070",24,13,Mint,true);
            Caption(new Label(),"正在更新到 v"+update.Channel.Target,53,25,Ink,true);
            Caption(state,"准备下载更新",117,15,Ink);
            Put(state,28,115,318,29);
            Caption(percent,"总进度   0%",115,15,Lime,true);
            Put(percent,350,115,147,24);
            percent.TextAlign=ContentAlignment.TopRight;
            Caption(amount,"本次下载  "+Installer.Volume(update.Route.Download),167,13,Muted);
            Put(amount,28,164,468,44);
            Put(bar,31,146,464,5);
            bar.BackColor=Color.FromArgb(31,49,60);
            fill.BackColor=Lime;
            fill.SetBounds(0,0,0,bar.Height);
            bar.Controls.Add(fill);
            Controls.Add(bar);
            var basis=new Label();
            Caption(basis,"当前版本   v"+update.Route.From,226,13,Muted);
            Put(basis,28,226,223,27);
            later.Text=normal?"稍后更新，先玩当前版本":"暂停更新";
            Put(later,282,215,213,42);
            later.BackColor=Color.FromArgb(32,52,62);later.ForeColor=Ink;
            later.FlatStyle=FlatStyle.Flat;later.FlatAppearance.BorderSize=0;
            later.Font=new Font("Microsoft YaHei UI",14*scale,GraphicsUnit.Pixel);
            later.Click+=(s,e)=>Pause();
            Controls.Add(later);
            FormClosing+=(s,e)=>{if(!finished){e.Cancel=true;Pause();}};
            Shown+=BeginUpdate;
        }
#if UPDATE_QA
        internal void Preview(string path) {
            Shown-=BeginUpdate;
            Opacity=0;ShowInTaskbar=false;
            Show();
            SetProgress(1,"下载更新",76200000,131250000,.32,"9.8 MiB/s");
            Update();
            using(var bmp=new Bitmap(Width,Height)) {
                DrawToBitmap(bmp,new Rectangle(0,0,Width,Height));
                bmp.Save(path,System.Drawing.Imaging.ImageFormat.Png);
            }
            finished=true;
            Close();
        }
#endif
        void Pause() {
            if(committing || finished)return;
            later.Enabled=false;
            cancel.Cancel();
            state.Text="正在保留下载进度";
        }
        void Report(int step,string title,long n,long total) {
            if(step>=4)committing=true;
            long now=tick.ElapsedMilliseconds;
            if(now-last<100 && n!=total && step<4)return;
            if(step>=4 && now-last<100 && n!=0 && n!=total)return;
            last=now;
            double f=total<=0?0:Math.Min(1,n/(double)total);
            double value=step==1?.55*f:step==2?.55+.15*f:step==3?.70+.27*f:.97+.03*f;
            string rate=meter.Speed(step,n,now);
            BeginInvoke((Action)(()=>{
                if(!finished&&!cancel.IsCancellationRequested)SetProgress(step,title,n,total,value,rate);
            }));
        }
        void SetProgress(int step,string title,long n,long total,double value,string rate) {
            state.Text=title;
            amount.Text=step>=4?"正在保存，请勿关闭":Installer.Volume(n)+"   /   "+Installer.Volume(total)+
                (rate.Length>0?"      "+rate:"");
            fill.Width=(int)(value*bar.Width);
            percent.Text="总进度   "+Math.Floor(value*100)+"%";
            if(committing)later.Enabled=false;
        }
        async void BeginUpdate(object sender,EventArgs e) {
            try {await Task.Run(()=>update.Run(cancel.Token,Report));}
            catch(Exception ex) {
                if(cancel.IsCancellationRequested)Deferred=true;
                else {
                    Failure=ex;
                    state.Text="本次更新未完成";
                    amount.Text=ex.Message;
                    later.Enabled=false;
                }
            }
            if(Failure!=null)await Task.Delay(2500);
            finished=true;
            Close();
        }
        protected override void Dispose(bool disposing) {
            if(disposing)cancel.Dispose();
            base.Dispose(disposing);
        }
    }
}

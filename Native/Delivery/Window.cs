using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace EquatorRun {
    internal sealed class Window : Form {
        const int W=978,H=566;
        static readonly Color Ink=Color.FromArgb(7,15,20), Paper=Color.FromArgb(245,249,250);
        static readonly Color Green=Color.FromArgb(202,255,70),Muted=Color.FromArgb(157,176,185);
        static readonly Color Cyan=Color.FromArgb(94,236,229),Well=Color.FromArgb(19,32,40);
        readonly Catalog catalog;
        readonly float scale;
        readonly Button browse,go,more,back,next,open,compat;
        readonly ContextMenuStrip links=new ContextMenuStrip();
        readonly TextBox file;
        readonly string[] photos={"robinson","lan","bay"};
        readonly string[] titles={"罗敏申路","林岚","滨海湾"};
        readonly string[] places={"ROBINSON ROAD","LAN   /   MANTA","MARINA BAY"};
        readonly Image[] shots=new Image[3];
        int shot;
        bool active,closing,ready,paused,error,existing,upgrading;
        CancellationTokenSource stop;
        string message,amount;
        float fill;
        long serial;
        static int Px(double x) {return (int)Math.Round(x);}
        Rectangle D(int x,int y,int width,int height) {
            return new Rectangle(Px(scale*x),Px(scale*y),Px(scale*width),Px(scale*height));
        }
        Button Action(string title,int x,int y,int width,int height,Color bg,Color fg,int size,EventHandler click,bool bold=false) {
            var b=new Button{
                Text=title,ForeColor=fg,BackColor=bg,FlatStyle=FlatStyle.Flat,
                Font=new Font("Microsoft YaHei UI",size*scale,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel),
                Bounds=D(x,y,width,height),Cursor=Cursors.Hand,UseVisualStyleBackColor=false,
                UseMnemonic=false,TextAlign=ContentAlignment.MiddleCenter,TabStop=true};
            b.FlatAppearance.BorderSize=0;
            b.FlatAppearance.MouseOverBackColor=bg==Green?Color.FromArgb(223,255,139):Color.FromArgb(37,59,69);
            b.FlatAppearance.MouseDownBackColor=bg==Green?Cyan:Color.FromArgb(43,74,78);
            b.Click+=click;
            Controls.Add(b);return b;
        }
        internal Window(Catalog c) {
            catalog=c;
            Text="赤道 2070    /    EQUATOR RUN";
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition=FormStartPosition.CenterScreen;
            FormBorderStyle=FormBorderStyle.FixedSingle;
            AutoScaleMode=AutoScaleMode.None;
            MaximizeBox=false;BackColor=Ink;
            DoubleBuffered=true;
            Rectangle area=Screen.PrimaryScreen.WorkingArea;
            using(var ctx=CreateGraphics())
                scale=Math.Min(ctx.DpiX/96f,Math.Min((area.Width-30f)/W,(area.Height-70f)/H));
            ClientSize=new Size(Px(scale*W),Px(scale*H));
            file=new TextBox{Bounds=D(50,295,290,23),BackColor=Well,ForeColor=Paper,BorderStyle=BorderStyle.None,
                Text=Installer.Suggested(c),AccessibleName="游戏文件夹",MaxLength=138,
                Font=new Font("Segoe UI",15*scale,GraphicsUnit.Pixel)};
            file.TextChanged+=delegate {if(!active)ResetStatus();};
            Controls.Add(file);
            browse=Action("选择…",355,283,75,43,Well,Cyan,14,Choose);
            go=Action("安装游戏    →",40,401,390,57,Green,Ink,18,Begin,true);
            more=Action("GitHub 发行页   ↗",36,495,133,37,Ink,Muted,13,
                delegate {
                    if(ready)links.Show(more,0,more.Height);
                    else Open(Installer.Page+"/tag/v"+catalog.Version);
                });
            links.Items.Add("标准启动",null,delegate{MakeLink(false);});
            links.Items.Add("DX11 兼容启动",null,delegate{MakeLink(true);});
            back=Action("‹",845,477,36,36,Well,Paper,22,delegate {Advance(-1);});
            next=Action("›",887,477,36,36,Well,Paper,22,delegate {Advance(1);});
            open=Action("打开目录",176,495,84,37,Ink,Cyan,13,delegate {Open(file.Text);});
            Action("安装即同意《使用说明》",260,495,177,37,Ink,Muted,13,Terms);
            compat=Action("DX11 兼容启动",278,401,152,57,Well,Cyan,15,Begin);
            compat.AccessibleDescription="旧显卡可用 DirectX 11 启动，光影和发丝效果会简化";
            SetReady(false);
            back.AccessibleName="上一张游戏截图";next.AccessibleName="下一张游戏截图";
            AcceptButton=go;
            FormClosing+=delegate(object sender,FormClosingEventArgs e) {
                if(active && e.CloseReason==CloseReason.UserClosing) {
                    closing=true;
                    e.Cancel=true;
                    Pause();
                }
            };
            ResetStatus();file.Select(0,0);
            Shown+=delegate {go.Select();};
        }
        void Terms(object sender,EventArgs args) {
            using(var help=new Form())
            using(var body=new TextBox())
            using(var input=new StreamReader(typeof(Window).Assembly.GetManifestResourceStream("Play.txt"))) {
                help.Text="赤道 2070  /  使用说明";
                help.StartPosition=FormStartPosition.CenterParent;
                help.Icon=Icon;
                help.AutoScaleMode=AutoScaleMode.None;
                help.ClientSize=new Size(Px(scale*646),Px(scale*493));
                help.BackColor=Well;
                help.Padding=new Padding(Px(scale*26));
                body.Multiline=true;
                body.WordWrap=true;
                body.ReadOnly=true;
                body.BackColor=Well;
                body.ForeColor=Paper;
                body.Font=new Font("Microsoft YaHei UI",15*scale,GraphicsUnit.Pixel);
                body.BorderStyle=BorderStyle.None;
                body.ScrollBars=ScrollBars.Vertical;
                body.Dock=DockStyle.Fill;
                body.Text=input.ReadToEnd().Replace("\r\n","\n").Replace("\n","\r\n");
                body.Select(0,0);
                help.Controls.Add(body);
                help.ShowDialog(this);
            }
        }
        void MakeLink(bool simple) {
            if(!ready||active||!IsInstalled())return;
            try {
                Shortcut.Write(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                               Path.GetFullPath(file.Text),simple);
                message=simple?"已在桌面创建 DX11 兼容快捷方式":"已在桌面创建「赤道 2070」快捷方式";
                Invalidate();
            } catch(Exception err) {MessageBox.Show(this,err.Message,Text);}
        }
        void SetReady(bool value) {
            more.Text=value?"创建桌面快捷方式":"GitHub 发行页   ↗";
            ready=open.Visible=compat.Visible=value;
            go.Bounds=D(40,401,value?228:390,57);
            go.Text=value?"启动游戏    →":"安装游戏    →";
        }
        void ResetStatus() {
            if(active)return;
            paused=error=false;
            SetReady(false);
            amount="";fill=0;
            message="点安装即可下载，也可把离线分卷放到安装器旁";
            existing=IsInstalled();
            upgrading=existing && Installer.NeedsUpdate(catalog,file.Text);
            if(existing) {
                message=upgrading?"已找到游戏，点击更新后将保留原有存档":"已找到游戏，校验文件后即可启动";
                go.Text=upgrading?"更新游戏    →":"校验游戏    →";
            }
            Invalidate();
        }
        bool IsInstalled() {
            try{return ValidFolder(file.Text) && File.Exists(Catalog.PathUnder(file.Text,Catalog.Exe));}catch{return false;}
        }
        void Open(string location) {
            try{Process.Start(new ProcessStartInfo(location){UseShellExecute=true});}
            catch(Exception ex){MessageBox.Show(this,ex.Message,Text);}
        }
        void Advance(int k) {shot=(shot+k+photos.Length)%photos.Length;Invalidate();}
        void Choose(object sender,EventArgs e) {
            if(active)return;
            using(var d=new FolderBrowserDialog()) {
                d.Description="选择安装位置，或选中原游戏目录进行更新";
                d.ShowNewFolderButton=true;
                if(Directory.Exists(file.Text))d.SelectedPath=file.Text;
                if(d.ShowDialog(this)==DialogResult.OK) {
                    var folder=new DirectoryInfo(d.SelectedPath);
                    file.Text=(String.Equals(folder.Name,"Equator Run 2070",StringComparison.OrdinalIgnoreCase) ||
                        folder.Name.StartsWith("Equator Run 2070 (",StringComparison.OrdinalIgnoreCase) ||
                        File.Exists(Path.Combine(folder.FullName,Catalog.Exe))) ?
                        folder.FullName:Installer.Destination(catalog,folder.FullName);
                }
            }
        }
        static bool ValidFolder(string folder) {
            try{
                var drive=Path.GetPathRoot(folder);
                return !String.IsNullOrWhiteSpace(folder) && !String.IsNullOrEmpty(drive) &&
                    drive.Length==3 && Char.IsLetter(drive[0]) && drive[1]==':' &&
                    folder.IndexOfAny(Path.GetInvalidPathChars())<0;
            }catch(ArgumentException){return false;}
        }
        void Pause() {
            if(stop!=null)stop.Cancel();
            go.Text="正在暂停…";go.Enabled=false;
        }
        async void Begin(object sender,EventArgs e) {
            if(active){Pause();return;}
            if(ready) {
                try{
                    string missing=LaunchRequirements.Missing();
                    if(missing!=null) {
                        var choice=MessageBox.Show(this,
                            "请安装或更新 "+missing+"。\r\n装好 Microsoft Visual C++ x64 运行库后，回到这里启动游戏\r\n\r\n"+
                            "是　打开微软官方下载页\r\n否　仍然启动游戏\r\n取消　留在安装器",
                            "检查 Windows 运行库",MessageBoxButtons.YesNoCancel,MessageBoxIcon.Information);
                        if(choice==DialogResult.Yes)Open("https://learn.microsoft.com/zh-cn/cpp/windows/latest-supported-vc-redist");
                        if(choice!=DialogResult.No)return;
                    }
                    var folder=Path.GetFullPath(file.Text);
                    var exe=Catalog.PathUnder(folder,Catalog.Exe);
                    Process.Start(new ProcessStartInfo(exe,sender==compat?"-dx11":""){WorkingDirectory=folder,UseShellExecute=false});
                    Close();
                }catch(Exception ex){MessageBox.Show(this,ex.Message,Text);}
                return;
            }
            if(!ValidFolder(file.Text.Trim())) {
                MessageBox.Show(this,"请填写游戏文件夹的完整路径",Text);return;
            }
            string root=file.Text.Trim();
            file.Text=root;
            long key=++serial;
            active=true;paused=error=false;
            file.ReadOnly=true;file.BackColor=Well;
            browse.Enabled=false;
            go.Text="暂停";
            stop=new CancellationTokenSource();
            var token=stop.Token;
            var watch=Stopwatch.StartNew();
            var meter=new InstallMeter();
            long last=-200;
            message=IsInstalled()?"正在检查本机游戏":"准备安装…";amount="";fill=0;
            Invalidate();
            try{
                await Task.Run(delegate {
                    new Installer(catalog,root,false,token,(stage,title,done,total)=>{
                        long now=watch.ElapsedMilliseconds;
                        string rate=meter.Speed(stage==7?1:stage,done,now);
                        if(now-last<94 && done<total)return;
                        float fraction=meter.Fraction(stage,done,total);
                        last=now;
                        BeginInvoke(new MethodInvoker(delegate{
                            if(active&&key==serial){
                                message=rate.Length>0?title+"     "+rate:title;
                                fill=fraction;
                                amount=stage==6 || stage==10?"":Installer.Volume(done)+"  /  "+Installer.Volume(total);
                                Invalidate(D(40,340,400,60));
                            }
                        }));
                    }).Run();
                },token);
                message=upgrading?"更新完成，存档已保留":existing?"游戏文件校验通过":"校验通过，游戏已装好";amount="100%";fill=1;SetReady(true);
            }catch(OperationCanceledException) {
                message="已暂停，下载进度已保留";amount="";paused=true;
                go.Text="继续    →";
            }catch(Exception ex) {
                paused=true;error=true;message="安装中断，点「继续」重试或另选目录";amount="";
                go.Text="继续    →";
                if(!closing)MessageBox.Show(this,ex.Message,Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);
            }finally{
                active=false;
                stop.Dispose();stop=null;
                browse.Enabled=go.Enabled=true;file.ReadOnly=false;
                Invalidate();
                if(closing)Close();
            }
        }

        Image Photo(int i) {
            if(shots[i]==null) {
                using(var stream=Catalog.Resource(photos[i]+".png"))
                using(var image=Image.FromStream(stream))
                    shots[i]=new Bitmap(image);
            }
            return shots[i];
        }
        protected override void Dispose(bool disposing) {
            if(disposing){links.Dispose();foreach(var image in shots)if(image!=null)image.Dispose();}
            base.Dispose(disposing);
        }
        static void Label(Graphics g,string text,float x,float y,float size,Color fg,bool bold=false,string face="Microsoft YaHei UI",bool right=false) {
            using(var font=new Font(face,size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
            using(var paint=new SolidBrush(fg))
            using(var format=new StringFormat(StringFormat.GenericTypographic)){
                if(right)format.Alignment=StringAlignment.Far;
                g.DrawString(text,font,paint,x,y,format);
            }
        }
        static void Block(Graphics g,int x,int y,float width,float height,Color color) {
            using(var bg=new SolidBrush(color))g.FillRectangle(bg,x,y,width,height);
        }
        protected override void OnPaint(PaintEventArgs e) {
            base.OnPaint(e);
            Graphics g=e.Graphics;
            g.ScaleTransform(scale,scale);
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
            g.SmoothingMode=SmoothingMode.AntiAlias;
            g.InterpolationMode=InterpolationMode.HighQualityBicubic;
            var picture=Photo(shot);
            var width=picture.Width*H/(float)picture.Height;
            var bounds=new Rectangle(470,0,W-470,H);
            var state=g.Save();
            g.SetClip(bounds,CombineMode.Intersect);
            g.DrawImage(picture,bounds.Left+(bounds.Width-width)*.5f,0,width,H);
            using(var b=new LinearGradientBrush(new Rectangle(470,295,W-470,272),Color.Transparent,Color.FromArgb(248,Ink),90f))
                g.FillRectangle(b,470,296,W-470,270);
            using(var b=new LinearGradientBrush(new Rectangle(469,0,142,H),Color.FromArgb(112,Ink),Color.Transparent,0f))
                g.FillRectangle(b,470,0,140,H);
            g.Restore(state);
            Block(g,508,435,24,2,Green);
            Label(g,"0"+(shot+1)+"   /   03     ·     游戏实景",545,427,12,Paper);
            Label(g,titles[shot],508,456,28,Paper,true);
            Label(g,places[shot],509,504,14,Cyan,false,"Bahnschrift");
            using(var pen=new Pen(Green,2.6f)){
                g.DrawEllipse(pen,42,42,26,26);
                g.DrawLine(pen,36,64,75,46);
                g.DrawArc(pen,37,47,36,17,12,132);
            }
            Label(g,"E Q U A T O R    R U N",84,46,15,Paper,true,"Bahnschrift");
            Label(g,"V "+catalog.Version,430,47,14,Muted,false,"Bahnschrift",true);
            Label(g,"赤道",36,83,52,Paper,true);
            Label(g,"2070",155,86,68,Green,true,"Bahnschrift");
            Label(g,"新加坡     /     WINDOWS  x64",41,168,14,Cyan);
            Block(g,40,205,390,1,Color.FromArgb(40,58,67));
            string mode=ready?"已安装":upgrading?"仅下载更新内容":existing?"校验本机文件":"下载   "+Installer.Volume(catalog.Packed);
            Label(g,mode,40,217,14,Muted);
            Label(g,"安装后   "+Installer.Volume(catalog.Unpacked),430,217,14,Muted,false,"Microsoft YaHei UI",true);
            Label(g,"游戏文件夹",40,255,14,Paper,true);
            Block(g,40,283,311,43,Well);
            if(active||paused||ready) {
                Block(g,40,345,390,3,Well);
                Block(g,40,345,390*fill,3,ready?Green:Cyan);
            }
            Label(g,message,40,359,13,error?Color.FromArgb(255,167,105):ready?Green:Muted);
            Label(g,amount,430,360,13,Paper,false,"Bahnschrift",true);
        }
#if SETUP_QA
        internal void Preview(string path) {
            ShowInTaskbar=false;Opacity=0;
            Show();Update();go.Select();
            for(int i=0;i<3;i++) {
                shot=i;
                if(i==1){
                    active=true;go.Text="暂停";
                    long sample=catalog.Packed/2;
                    amount=Installer.Volume(sample)+"  /  "+Installer.Volume(catalog.Packed);
                    fill=new InstallMeter().Fraction(1,sample,catalog.Packed);
                    int part=1;long end=0;
                    foreach(var item in catalog.Parts){end+=item.Size;if(end>=sample)break;part++;}
                    message="下载分卷  "+part+" / "+catalog.Parts.Count+"     12.6 MiB/s";
                }
                if(i==2){active=false;SetReady(true);amount="100%";fill=1;message="校验通过，游戏已装好";}
                using(var bmp=new Bitmap(ClientSize.Width,ClientSize.Height)) {
                    using(var g=Graphics.FromImage(bmp)){
                        g.Clear(Ink);
                        OnPaint(new PaintEventArgs(g,ClientRectangle));
                    }
                    foreach(Control child in Controls)
                        if(child.Visible)child.DrawToBitmap(bmp,child.Bounds);
                    bmp.Save(path+"-"+shot+".png",System.Drawing.Imaging.ImageFormat.Png);
                }
            }
            Hide();
        }
#endif
    }
}

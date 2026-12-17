using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Threading.Tasks;
using System.Windows.Forms;

internal static class AxolotlLauncher
{
    const string Release = "https://github.com/Princess8815/PrincessTGMusic/releases/download/axolotl-godot-preview-0.1.0/";
    const string LocalPreview = "http://127.0.0.1:5502/rpg/downloads/local/Axolotl-RPG-Web-Preview-2.1.2.zip";
    const string PublishedPreview = "https://github.com/Princess8815/PrincessTGMusic/archive/refs/heads/feat/axolotl-2-1-2-social-preview.zip";
    sealed class Build
    {
        public string Label, Description, Download, SecondaryLabel, Secondary;
        public Build(string label, string description, string download, string secondaryLabel, string secondary)
        { Label=label; Description=description; Download=download; SecondaryLabel=secondaryLabel; Secondary=secondary; }
        public bool Native {get {return Download.EndsWith(".msi",StringComparison.OrdinalIgnoreCase);}}
        public override string ToString() { return Label; }
    }
    static readonly Build[] Builds = {
        new Build("Godot C# 0.1.0 (early prototype)", "Native Windows x64 prototype. Includes the farmhouse and first farming lesson. No account or shared saves. Run the downloaded Setup, then click Play installed game or find Axolotl RPG Preview in Start.", Release+"Axolotl-RPG-Windows-x64-Setup.msi", "Portable ZIP", Release+"Axolotl-RPG-Windows-x64-Preview.zip"),
        new Build("Web Alpha 2.1.2 (preview branch)", "The full browser-game branch, not a Godot port. The default download is the latest published branch. The local snapshot button needs your VS Code Live Server at port 5502. To run the downloaded game, extract it and open rpg/launcher/Start-Web-Preview.cmd (Node.js required).", PublishedPreview, "Local 5502 snapshot", LocalPreview)
    };

    static Build CatalogBuild(ReleaseCatalog.BuildLink link)
    {
        return new Build("Godot C# "+link.Version+(link.Local?" (local native build)":" (published native build)"),
            link.Local?"Test build from the local Godot branch. This build does not include the full web game yet. Run Setup and leave Launch checked on Finish.":
            "Native Windows x64 build from the official RPG releases. Release coverage depends on the version. Run Setup, then click Play installed game.",
            link.Setup,"Portable ZIP",link.Portable);
    }

    static async Task RefreshVersions(ComboBox versions,Label state,bool local)
    {
        try
        {
            var links=await Task.Run(()=>{
                var json=ReleaseCatalog.ReadJson(local?ReleaseCatalog.LocalRoot+"native-versions.json":ReleaseCatalog.GithubApi,local);
                return local?ReleaseCatalog.Local(json):ReleaseCatalog.Published(json);
            });
            if(versions.IsDisposed)return;
            var selected=versions.SelectedItem as Build;
            versions.BeginUpdate();
            try{
                var existing=versions.Items.Cast<Build>().Select(b=>b.Download).ToList();
                foreach(var link in links)if(!existing.Contains(link.Setup)){versions.Items.Add(CatalogBuild(link));existing.Add(link.Setup);}
                if(selected!=null)versions.SelectedItem=selected;
            }finally{versions.EndUpdate();}
            if(!local)state.Text="Published versions checked";
        }
        catch(Exception){if(!local&&!state.IsDisposed)state.Text="Offline: showing saved and local options";}
    }

    static void Open(string url)
    {
        if(String.IsNullOrEmpty(url))return;
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute=true }); }
        catch (Exception e) { MessageBox.Show(e.Message,"Could not open download",MessageBoxButtons.OK,MessageBoxIcon.Error); }
    }

    [STAThread] static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var form=new Form { Text="Axolotl RPG Launcher", AutoScaleMode=AutoScaleMode.Dpi, StartPosition=FormStartPosition.CenterScreen, ClientSize=new Size(560,310), MinimumSize=new Size(550,315), BackColor=Color.FromArgb(24,55,59), ForeColor=Color.FromArgb(255,241,207), Font=new Font("Segoe UI",10) };
        var layout=new TableLayoutPanel { Dock=DockStyle.Fill, Padding=new Padding(18), ColumnCount=1, RowCount=6 };
        layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.Percent,100)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        form.Controls.Add(layout);
        layout.Controls.Add(new Label { Text="Axolotl RPG", Font=new Font("Segoe UI",20,FontStyle.Bold), AutoSize=true });
        var label=new Label { Text="Game version", AutoSize=true, Margin=new Padding(3,8,3,3) }; layout.Controls.Add(label);
        var versions=new ComboBox { Name="Version", AccessibleName="Game version", DropDownStyle=ComboBoxStyle.DropDownList, Dock=DockStyle.Top };
        versions.Items.AddRange(Builds); layout.Controls.Add(versions);
        var description=new Label { Dock=DockStyle.Fill, Margin=new Padding(3,9,3,4), TextAlign=ContentAlignment.TopLeft }; layout.Controls.Add(description);
        var status=new Label { Text="Checking for new builds…",AutoSize=true,ForeColor=Color.FromArgb(197,215,195) };layout.Controls.Add(status);
        var actions=new FlowLayoutPanel { Dock=DockStyle.Fill, AutoSize=true, WrapContents=false }; layout.Controls.Add(actions);
        var download=new Button { AutoSize=true, UseVisualStyleBackColor=true, ForeColor=SystemColors.ControlText, Text="Download Setup" };
        var secondary=new Button { AutoSize=true, UseVisualStyleBackColor=true, ForeColor=SystemColors.ControlText };
        var play=new Button { AutoSize=true, UseVisualStyleBackColor=true, ForeColor=SystemColors.ControlText, Text="Play installed game" };
        actions.Controls.Add(download); actions.Controls.Add(secondary); actions.Controls.Add(play);
        versions.SelectedIndexChanged+=(sender,evt)=>{
            var b=versions.SelectedItem as Build;if(b==null)return;
            description.Text=b.Description; secondary.Text=b.SecondaryLabel; secondary.Visible=!String.IsNullOrEmpty(b.Secondary);
            download.Text=b.Native?"Download Setup":"Download Web ZIP";
            if(b.Native)actions.Controls.Add(play); else actions.Controls.Remove(play);
        };
        play.Click+=(sender,evt)=>{
            var exe=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","PrincessTG Creations","Axolotl RPG Preview","Axolotl RPG.exe");
            if(!File.Exists(exe)){
                MessageBox.Show("Download Setup and run it from your Downloads folder first. Then come back here and click Play installed game.","Axolotl RPG is not installed",MessageBoxButtons.OK,MessageBoxIcon.Information);
                return;
            }
            try { Process.Start(new ProcessStartInfo(exe) { WorkingDirectory=Path.GetDirectoryName(exe), UseShellExecute=true }); }
            catch(Exception e){ MessageBox.Show(e.Message,"Could not open Axolotl RPG",MessageBoxButtons.OK,MessageBoxIcon.Error); }
        };
        download.Click+=(sender,evt)=>Open(((Build)versions.SelectedItem).Download);
        secondary.Click+=(sender,evt)=>Open(((Build)versions.SelectedItem).Secondary);
        form.AcceptButton=download; versions.SelectedIndex=0;
        if (args.Length==1 && args[0]=="--self-test")
        {
            var ok=ReleaseCatalog.SelfTest() && versions.Items.Count==2 && secondary.Text=="Portable ZIP" && actions.Controls.Contains(play) && download.Text=="Download Setup" &&
                ((Build)versions.SelectedItem).Download.EndsWith(".msi");
            versions.SelectedIndex=1;
            ok=ok && secondary.Text=="Local 5502 snapshot" && !actions.Controls.Contains(play) && download.Text=="Download Web ZIP" && description.Text.Contains("Node.js") &&
                ((Build)versions.SelectedItem).Download.EndsWith(".zip") &&
                ((Build)versions.SelectedItem).Secondary.StartsWith("http://127.0.0.1:5502/");
            form.Dispose(); if(!ok) Environment.ExitCode=1;
            return;
        }
        versions.SelectedIndex=1; // Open on the full branch, not the early native prototype.
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        form.Shown+=async(sender,evt)=>{versions.Focus();await Task.WhenAll(RefreshVersions(versions,status,true),RefreshVersions(versions,status,false));};
        Application.Run(form);
    }
}

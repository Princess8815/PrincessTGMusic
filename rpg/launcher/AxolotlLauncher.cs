using System;
using System.Diagnostics;
using System.Drawing;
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
        public override string ToString() { return Label; }
    }
    static readonly Build[] Builds = {
        new Build("Godot C# Preview 0.1.0", "Native Windows x64 prototype. Includes the farmhouse and first farming lesson. No account or shared saves.", Release+"Axolotl-RPG-Windows-x64-Setup.msi", "Portable ZIP", Release+"Axolotl-RPG-Windows-x64-Preview.zip"),
        new Build("Web Alpha 2.1.2 (preview branch)", "The full browser-game branch, not a Godot port. The default download is the latest published branch. The local snapshot button needs your VS Code Live Server at port 5502. To run the downloaded game, extract it and open rpg/launcher/Start-Web-Preview.cmd (Node.js required).", PublishedPreview, "Local 5502 snapshot", LocalPreview)
    };

    static void Open(string url)
    {
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute=true }); }
        catch (Exception e) { MessageBox.Show(e.Message,"Could not open download",MessageBoxButtons.OK,MessageBoxIcon.Error); }
    }

    [STAThread] static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var form=new Form { Text="Axolotl RPG Launcher", AutoScaleMode=AutoScaleMode.Dpi, StartPosition=FormStartPosition.CenterScreen, ClientSize=new Size(510,278), MinimumSize=new Size(460,300), BackColor=Color.FromArgb(24,55,59), ForeColor=Color.FromArgb(255,241,207), Font=new Font("Segoe UI",10) };
        var layout=new TableLayoutPanel { Dock=DockStyle.Fill, Padding=new Padding(18), ColumnCount=1, RowCount=5 };
        layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize)); layout.RowStyles.Add(new RowStyle(SizeType.Percent,100)); layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        form.Controls.Add(layout);
        layout.Controls.Add(new Label { Text="Axolotl RPG", Font=new Font("Segoe UI",20,FontStyle.Bold), AutoSize=true });
        var label=new Label { Text="Game version", AutoSize=true, Margin=new Padding(3,8,3,3) }; layout.Controls.Add(label);
        var versions=new ComboBox { Name="Version", AccessibleName="Game version", DropDownStyle=ComboBoxStyle.DropDownList, Dock=DockStyle.Top };
        versions.Items.AddRange(Builds); layout.Controls.Add(versions);
        var description=new Label { Dock=DockStyle.Fill, Margin=new Padding(3,9,3,4), TextAlign=ContentAlignment.TopLeft }; layout.Controls.Add(description);
        var actions=new FlowLayoutPanel { Dock=DockStyle.Fill, AutoSize=true, WrapContents=false }; layout.Controls.Add(actions);
        var download=new Button { AutoSize=true, UseVisualStyleBackColor=true, ForeColor=SystemColors.ControlText, Text="Download selected version" };
        var secondary=new Button { AutoSize=true, UseVisualStyleBackColor=true, ForeColor=SystemColors.ControlText };
        actions.Controls.Add(download); actions.Controls.Add(secondary);
        versions.SelectedIndexChanged+=(sender,evt)=>{var b=(Build)versions.SelectedItem;description.Text=b.Description;secondary.Text=b.SecondaryLabel;};
        download.Click+=(sender,evt)=>Open(((Build)versions.SelectedItem).Download);
        secondary.Click+=(sender,evt)=>Open(((Build)versions.SelectedItem).Secondary);
        form.AcceptButton=download; versions.SelectedIndex=0;
        if (args.Length==1 && args[0]=="--self-test")
        {
            var ok=versions.Items.Count==2 && secondary.Text=="Portable ZIP" &&
                ((Build)versions.SelectedItem).Download.EndsWith(".msi");
            versions.SelectedIndex=1;
            ok=ok && secondary.Text=="Local 5502 snapshot" && description.Text.Contains("Node.js") &&
                ((Build)versions.SelectedItem).Download.EndsWith(".zip") &&
                ((Build)versions.SelectedItem).Secondary.StartsWith("http://127.0.0.1:5502/");
            form.Dispose(); if(!ok) Environment.ExitCode=1;
            return;
        }
        form.Shown+=(sender,evt)=>versions.Focus();
        Application.Run(form);
    }
}

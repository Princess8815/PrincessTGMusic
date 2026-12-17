using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

internal static class ReleaseCatalog
{
    internal const string LocalRoot = "http://127.0.0.1:5502/rpg/downloads/local/";
    internal const string GithubApi = "https://api.github.com/repos/Princess8815/PrincessTGMusic/releases?per_page=100";
    internal const string ReleaseRoot = "https://github.com/Princess8815/PrincessTGMusic/releases/download/";
    private const string TagPrefix = "axolotl-godot-preview-";
    private const string VersionPattern = @"[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}";
    internal sealed class Asset
    {
        public string name {get;set;}
        public string browser_download_url {get;set;}
    }
    internal sealed class Release
    {
        public string tag_name {get;set;}
        public bool draft {get;set;}
        public Asset[] assets {get;set;}
    }
    internal sealed class BuildLink
    {
        public string Version, Setup, Portable;
        public bool Local;
    }
    internal static string ReadJson(string url, bool local)
    {
        var request=WebRequest.CreateHttp(url);
        request.UserAgent="Axolotl-RPG-Launcher/1";
        request.Accept="application/json";
        request.Timeout=local?1600:4500;
        request.ReadWriteTimeout=request.Timeout;
        request.AllowAutoRedirect=false;
        if(local)request.Proxy=null;
        using(var response=(HttpWebResponse)request.GetResponse())
        {
            if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>1048576)return "";
            using(var reader=new StreamReader(response.GetResponseStream(),Encoding.UTF8))
            {
                var buffer=new char[1048577];
                var size=reader.ReadBlock(buffer,0,buffer.Length);
                return size==buffer.Length?"":new string(buffer,0,size);
            }
        }
    }
    internal static List<BuildLink> Published(string json)
    {
        var list=new List<BuildLink>();
        foreach(var release in new JavaScriptSerializer().Deserialize<Release[]>(json)??new Release[0])
        {
            if(release==null||release.draft||!Regex.IsMatch(release.tag_name??"","^"+TagPrefix+VersionPattern+"$"))continue;
            var root=ReleaseRoot+release.tag_name+"/";
            var build=new BuildLink {Version=release.tag_name.Substring(TagPrefix.Length)};
            foreach(var asset in release.assets??new Asset[0])
            {
                if(asset==null||asset.browser_download_url!=root+asset.name)continue;
                if(asset.name=="Axolotl-RPG-Windows-x64-Setup.msi"||asset.name=="Axolotl-RPG-Godot-"+build.Version+"-Setup.msi")build.Setup=asset.browser_download_url;
                if(asset.name=="Axolotl-RPG-Windows-x64-Preview.zip")build.Portable=asset.browser_download_url;
            }
            if(build.Setup!=null)list.Add(build);
        }
        list.Sort((a,b)=>new Version(b.Version).CompareTo(new Version(a.Version)));
        return list;
    }
    internal static List<BuildLink> Local(string json)
    {
        var list=new List<BuildLink>();
        foreach(var name in new JavaScriptSerializer().Deserialize<string[]>(json)??new string[0])
        {
            var match=Regex.Match(name??"","^Axolotl-RPG-Godot-("+VersionPattern+")-Setup\\.msi$");
            if(!match.Success)continue;
            list.Add(new BuildLink { Version=match.Groups[1].Value, Setup=LocalRoot+name, Local=true });
        }
        list.Sort((a,b)=>new Version(b.Version).CompareTo(new Version(a.Version)));
        return list;
    }
    internal static bool SelfTest()
    {
        const string name="Axolotl-RPG-Windows-x64-Setup.msi";
        var trusted=ReleaseRoot+TagPrefix+"9.8.7/"+name;
        var releases="[{\"tag_name\":\""+TagPrefix+"9.8.7\",\"draft\":false,\"assets\":[{\"name\":\""+name+"\",\"browser_download_url\":\""+trusted+"\"}]},"+
          "{\"tag_name\":\""+TagPrefix+"9.9.9\",\"draft\":false,\"assets\":[{\"name\":\""+name+"\",\"browser_download_url\":\"https://example.com/fake.msi\"}]},"+
          "{\"tag_name\":\""+TagPrefix+"9.9.8\",\"draft\":true,\"assets\":[{\"name\":\""+name+"\",\"browser_download_url\":\""+ReleaseRoot+TagPrefix+"9.9.8/"+name+"\"}]}]";
        var published=Published(releases);
        var local=Local("[\"Axolotl-RPG-Godot-0.1.1-Setup.msi\",\"../Axolotl-RPG-Godot-9.9.9-Setup.msi\",\"Axolotl-RPG-Godot-8.0.10-Setup.msi\"]");
        return published.Count==1&&published[0].Setup==trusted&&local.Count==2&&local[0].Version=="8.0.10"&&local[1].Setup==LocalRoot+"Axolotl-RPG-Godot-0.1.1-Setup.msi";
    }
}

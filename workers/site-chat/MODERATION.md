# Chat screening (preview only)

Both chat rooms enforce the 250-character limit regardless of whether screening is
enabled. To try screening in **VS Code Live Server**, stop the community test
server and open a PowerShell terminal in the updated checkout:

```powershell
$key = Read-Host "OpenAI API key" -AsSecureString
$env:OPENAI_API_KEY = [pscredential]::new("openai", $key).GetNetworkCredential().Password
$env:CHAT_OPENAI_MODERATION = "yes"
node scripts/community-local-server.mjs
```

The key stays in that terminal and its child process. Never paste it into chat,
commit it or put it in browser code. When finished, stop the server and close the
terminal, or run `Remove-Item Env:OPENAI_API_KEY, Env:CHAT_OPENAI_MODERATION`.

Refresh Live Server. Sign in with real site accounts on the local site's live
Firebase mode; synthetic demo and emulator accounts never call OpenAI. The site
asks members to accept the updated rules before their first screened post. Try a
normal post first. Staff can find held posts in **Chat Settings → Staff
moderation**, separately for Global Chat and RPG Chat. Approving publishes;
rejecting leaves the post hidden. Neither automatically mutes or bans anyone.
Only message text goes to OpenAI. If the check cannot complete, the post stays
unpublished and the sender can retry. Existing messages are not screened retroactively.

For a separately authorized hosted preview deployment, use a dedicated chat
Worker secret called `OPENAI_API_KEY` and set `CHAT_OPENAI_MODERATION=yes` in that
Worker's preview settings. The setting defaults off; nothing here changes main
or enables public chat.

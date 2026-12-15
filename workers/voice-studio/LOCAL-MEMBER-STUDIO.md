# Member Voice Studio preview

Open **Members → Starlight Voice Studio** from the hosted preview, or from the site's index in VS Code Live Server (ports 5500 through 5509). The member connection uses the private hosted Worker in both cases. A signed-in, email-verified active preview account is required; no local connector, terminal key, or pairing code is used.

The member enters their own restricted ElevenLabs key in the password field. Enable User (read), Voices (read), and Text to Speech on that key. The Worker verifies the workspace against ElevenLabs, rejects any configured owner-workspace fingerprint, and encrypts the accepted credential for that member's account. Membership and provider workspace are independent. Disconnect deletes the session; sessions also expire after eight hours. Any older connection missing a verified workspace fingerprint is discarded. Do not connect with the owner workspace for testing.

Set MEMBER_VOICE_OWNER_WORKSPACE_SHA256 in the private Worker deployment configuration to the SHA-256 fingerprint of the owner ElevenLabs workspace ID before enabling connections. The configuration can accept a comma-separated list. Never commit API keys, session secrets, or environment-specific fingerprints. Check the hosted preview with a separate workspace before any public launch.

Local audio and drafts stay on the device. Speech, sound effects, transcription and dubbing use the connected workspace's ElevenLabs permissions and credits. Subscription perks appear on Upgrade Membership alongside the other perks. The retired PowerShell launcher only supports removing its old saved key with -ForgetSavedKey; the owner's staff studio is separate.

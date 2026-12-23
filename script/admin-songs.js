import {mountSongRadio,stationWrite} from "./admin-song-radio.js?v=streaming-date-metadata-1";
import {
  compareRecentPlaylists, ensurePlaylists, getPlaylists, getAudioIndex, keyForSong,
  stageSongAtPlaylistTop
} from "./music-playlists.js";
import {mountSongAudio} from "./admin-song-audio.js";
import {publicError,withErrorCode} from "./site-errors.js";
import {songAlbums,albumRecordMap,fillAlbumSelectors,validatedAlbums,membershipFields,releaseForAlbums} from "./song-albums.js";

import { auth, db } from "./firebase.js";

import {
  doc,
  collection,
  getDocsFromServer,
  getDocFromServer,
  FieldPath,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

import {
  verifyStaff,
  guardStaffPage
} from "./staff-auth.js";

import {
  loadAllSongs, invalidateSongCatalog
} from "./song-data.js";

import {
  cleanLyrics
} from "./song-lyrics.js";

// ==========================================
// DATABASE SETTINGS
// ==========================================

const SONG_COLLECTION = "songs";
const ALBUM_COLLECTION = "enums";
const ALBUM_DOCUMENT = "albums";

const SONG_JSON_URL =
  "../audioPlayer/audio/song-details.json";

// ==========================================
// SONG ID GENERATOR
// ==========================================

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "song";
}

// ==========================================
// CURRENT ACCOUNT USERNAME
// ==========================================


function getUsername() {
  return "PrincessTG";
}


// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

  const form = document.getElementById("add-song-form");

  const titleInput = document.getElementById("song-title");
  const descriptionInput = document.getElementById(
    "song-description"
  );

  const albumSelect = document.getElementById("song-album");
  const albumStatus = document.getElementById("album-status");
  const albumSelects=[albumSelect,...[2,3].map(i=>document.getElementById("song-album-"+i))];
  let albumRecords=new Map();

  const genreSelect = document.getElementById("song-genre");
  const releaseInput = document.getElementById("song-release");

  const submittedByInput = document.getElementById("song-by");
  const lyricsInput = document.getElementById("song-lyrics");
  const lyricsCollapsedInput = document.getElementById(
  "add-lyrics-collapsed"
);

const translationCollapsedInput = document.getElementById(
  "add-translation-collapsed"
);


// ==========================================
// OPTIONAL ENGLISH TRANSLATION
// ==========================================

const translationCheckbox = document.getElementById(
  "add-has-translation"
);

const translationContainer = document.getElementById(
  "add-translation-container"
);

const translationInput = document.getElementById(
  "song-translation"
);

function syncAddTranslation() {
  const enabled = translationCheckbox.checked;

  translationContainer.hidden = !enabled;
  translationInput.disabled = !enabled;
  translationInput.required = enabled;
}

translationCheckbox.addEventListener(
  "change",
  syncAddTranslation
);

syncAddTranslation();

form.addEventListener("reset", () => {
  setTimeout(syncAddTranslation, 0);
});

  const previewButton = document.getElementById(
    "preview-lyrics"
  );

  const previewContainer = document.getElementById(
    "preview-container"
  );

  const lyricsPreview = document.getElementById(
    "lyrics-preview"
  );

  const saveButton = document.getElementById("save-song");
  const status = document.getElementById("add-song-status");

  // ========================================
  // VERIFY ACCESS TO ADMIN PAGE
  // ========================================

  const allowed = await guardStaffPage({
    contentId: "admin-content",
    statusId: "admin-status",
    redirectURL: "../index.html"
  });

  if (!allowed) return;
  const songAudio=mountSongAudio(form,titleInput);
  const songRadio=mountSongRadio(form,genreSelect);
  const playlistCheck=document.getElementById("song-add-to-playlist");
  const playlistSelect=document.getElementById("song-playlist");
  const playlistStatus=document.getElementById("song-playlist-status");
  const formUid=auth.currentUser?.uid;
  let playlistChoice="", playlistLoading=true, playlistFailed=false, saving=false;
  function refreshPlaylists(){
    const sameAccount=auth.currentUser?.uid===formUid;
    const items=sameAccount?getPlaylists().sort(compareRecentPlaylists):[];
    const missing=!!playlistChoice&&!items.some(p=>p.id===playlistChoice);
    playlistCheck.disabled=!items.length&&!playlistCheck.checked;
    playlistSelect.disabled=!items.length||!playlistCheck.checked;
    playlistSelect.required=!playlistSelect.disabled;
    playlistSelect.replaceChildren(...(items.length
      ?[...(missing?[new Option("Choose another playlist","")]:[]),...items.map(p=>new Option(p.name,p.id))]
      :[new Option(sameAccount&&playlistLoading?"Loading your playlists…"
        :playlistFailed||!sameAccount?"Playlists unavailable":"No playlists yet","")]));
    if(playlistChoice)playlistSelect.value=missing?"":playlistChoice;
    playlistStatus.textContent=playlistFailed?"Reload to try loading your playlists again."
      :missing?"The selected playlist is no longer available."
      :sameAccount&&!playlistLoading&&!items.length?"Create a playlist in My Profile first.":"";
  }
  playlistCheck.addEventListener("change",()=>{
    playlistChoice=playlistCheck.checked?playlistSelect.value:"";
    refreshPlaylists();
  });
  playlistSelect.addEventListener("change",()=>{playlistChoice=playlistSelect.value;});
  form.addEventListener("reset",()=>{playlistChoice="";queueMicrotask(refreshPlaylists);});
  window.addEventListener("princesstg:playlists-change",refreshPlaylists);
  void ensurePlaylists(formUid).catch(error=>{
    console.error("Playlist loading error:",error);
    playlistFailed=true;
  }).finally(()=>{playlistLoading=false;refreshPlaylists();});

  let allowedAlbums = [];

  function showStatus(message, error = false) {
    status.textContent=error?withErrorCode(message,"PTG-901"):message;
    status.style.color = error
      ? "#fca5a5"
      : "#86efac";
  }

  // ========================================
  // SHOW ACCOUNT USERNAME
  // ========================================

  submittedByInput.value = getUsername(
    auth.currentUser
  );

  // ========================================
  // POPULATE GENRES
  // ========================================

  if (
    typeof window.populatePrincessTGGenres ===
    "function"
  ) {
    window.populatePrincessTGGenres();
  }

  if (genreSelect.options.length <= 1) {
    showStatus(
      publicError(null,"PTG-901"),
      true
    );
  }

  // ========================================
  // LOAD ALBUMS FROM FIRESTORE
  // ========================================

  function previewRelease(){
    document.getElementById("song-album-release-preview").textContent="Earliest song release: "+releaseForAlbums(albumSelects.map(s=>s.value).filter(Boolean),releaseInput.value,albumRecords);
  }
  albumSelects.forEach(s=>s.addEventListener("change",previewRelease));
  releaseInput.addEventListener("input",previewRelease);
  form.addEventListener("reset",()=>queueMicrotask(previewRelease));
  async function loadAlbums() {
    const selected=albumSelects.map(s=>s.value);
    albumSelects.forEach(s=>s.disabled=true);
    saveButton.disabled = true;

    albumStatus.textContent = "Loading albums...";

    const [snapshot,rich]=await Promise.all([getDocFromServer(doc(db,ALBUM_COLLECTION,ALBUM_DOCUMENT)),getDocsFromServer(collection(db,"albums"))]);
    albumRecords=albumRecordMap(rich);

    if (!snapshot.exists()) {
      throw new Error(
        "Album list unavailable."
      );
    }

    const values = snapshot.data().values;

    if (!Array.isArray(values)) {
      throw new Error(
        "enums/albums must contain a values array."
      );
    }

    allowedAlbums = [
      ...new Set(
        values
          .filter(value =>
            typeof value === "string" &&
            value.trim()
          )
          .map(value => value.trim())
      )
    ].sort((a, b) => a.localeCompare(b));

    if (!allowedAlbums.length) {
      throw new Error(
        "No albums found in enums/albums."
      );
    }

    fillAlbumSelectors(albumSelects,allowedAlbums,selected);
    previewRelease();
    saveButton.disabled = saving;

    albumStatus.textContent =
      `${allowedAlbums.length} albums loaded.`;
  }

  try {
    await loadAlbums();
  } catch (error) {
    console.error("Album loading error:", error);

    albumStatus.textContent = publicError(error,"PTG-901");

    showStatus(
      publicError(error,"PTG-901"),
      true
    );
  }


// Keep the Add Song selector synchronized with album management.
window.addEventListener("princesstg:albums-updated", () => {
  void loadAlbums().catch(error => {
    console.error("Album selector refresh failed:", error);
    albumStatus.textContent = publicError(error,"PTG-901");
  });
});

// Album Add/Edit/Delete now belongs to admin-albums.js.
// Keep song loading and saving independent of album management.

  // ========================================
  // PREVIEW FORMATTED LYRICS
  // ========================================

  previewButton.addEventListener("click", () => {

    const formatted = cleanLyrics(
      lyricsInput.value
    );

    if (!formatted) {
      showStatus(
        "Enter lyrics before previewing.",
        true
      );
      return;
    }

    lyricsPreview.textContent = formatted;
    previewContainer.hidden = false;

    showStatus("Lyrics preview generated.");
  });

  lyricsInput.addEventListener("input", () => {
    previewContainer.hidden = true;
  });

  form.addEventListener("reset", () => {
    previewContainer.hidden = true;
    status.textContent = "";

    // Reset does not remove the login identity.
    submittedByInput.value = getUsername(
      auth.currentUser
    );
  });

  // ========================================
  // SAVE SONG TO DATABASE
  // ========================================

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if(saveButton.disabled||saving)return;
    saving=true;
    saveButton.disabled = true;
    const requestedPlaylist=playlistCheck.checked?playlistSelect.value:"";
    const wantsPlaylist=playlistCheck.checked;

    try {
      if(wantsPlaylist&&(!requestedPlaylist||playlistSelect.disabled)){
        showStatus("Choose an available playlist or uncheck Add to top of playlist. Nothing was saved.",true);
        return;
      }
      // ====================================
      // VERIFY AUTHORIZATION AGAIN
      // ====================================

      const authorized = await verifyStaff();

      if (!authorized) {
        throw new Error(
          "Administrator permissions required."
        );
      }

      const user = auth.currentUser;

      if (!user || user.uid!==formUid) {
        throw new Error(
          "You must be signed in."
        );
      }

      // ====================================
      // COLLECT FORM VALUES
      // ====================================

      const title = titleInput.value.trim();
      const description =
        descriptionInput.value.trim();

      const names=validatedAlbums(albumSelects.map(s=>s.value),allowedAlbums);
      const genre=genreSelect.value;
      const originalReleaseDate=releaseInput.value||"tbd";
      const freshRecords=albumRecordMap(await getDocsFromServer(collection(db,"albums")));
      const releaseDate=releaseForAlbums(names,originalReleaseDate,freshRecords);

      const lyrics = cleanLyrics(
        lyricsInput.value
      );


const translation = translationCheckbox.checked
  ? translationInput.value
      .replace(/\r\n?/g, "\n")
      .trim()
  : "";

if (translationCheckbox.checked && !translation) {
  throw new Error(
    "Enter an English translation or uncheck the option."
  );
}

if (translation.length > 100000) {
  throw new Error("Translation is too long.");
}


      const username = getUsername(user);

      if (!title) {
        throw new Error("Song title is required.");
      }

      if (!lyrics) {
        throw new Error("Song lyrics are required.");
      }

      const genres =
        window.PrincessTGGenres || [];

      if (!genres.includes(genre)) {
        throw new Error(
          "Please select a valid genre."
        );
      }

      // ====================================
      // FIND AN AVAILABLE SONG PAGE ID
      // ====================================
      // Check songs in BOTH JSON and Firestore
      // so new records do not reuse an ID.
      // ====================================

      showStatus("Checking existing songs...");

      const existingSongs = await loadAllSongs(
        SONG_JSON_URL, {strict:true}
      );

      const usedIds = new Set(
        existingSongs.map(song =>
          slugify(song.pageId || song.title)
        )
      );

      const baseId = slugify(title);

      let pageId = baseId;
      let suffix = 2;

      while (usedIds.has(pageId)) {
        pageId = `${baseId}-${suffix}`;
        suffix += 1;
      }

      // ====================================
      // CREATE NEW SONG OBJECT
      // ====================================

      const queuedForNewsletter = document.getElementById("add-newsletter-queue").checked;
      const radioIntent=songRadio.intent(genre);
      const audioFields=await songAudio.prepare(title,pageId);
      const {radio,...radioFields}=await songRadio.prepare(radioIntent,audioFields,songAudio,title);
      const newSong = {
        ...audioFields,
        ...radioFields,
        title,
        pageId,
        description,
        ...membershipFields(names),
        genre,
        originalReleaseDate,
        releaseDate,
        lyrics,
        lyricsCollapsed: lyricsCollapsedInput.checked,
translationCollapsed: translationCollapsedInput.checked,
        newsletterQueued: queuedForNewsletter,
        ...(translation ? { translation } : {}),

        submittedBy: {
          uid: user.uid,
          username
        },

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const songRef = doc(
        db,
        SONG_COLLECTION,
        pageId
      );

      // ====================================
      // WRITE TO FIRESTORE
      // ====================================
      // Transaction prevents overwriting an
      // existing Firestore document.
      // ====================================

      showStatus("Saving song…");

      const playlistKey=requestedPlaylist
        ?newSong.file||keyForSong(newSong,await getAudioIndex().catch(()=>[]))
        :null;
      const playlistName=await runTransaction(db, async transaction => {

        const snapshot = await transaction.get(songRef);

        if (snapshot.exists()) {
          throw new Error(
            "This song ID already exists. " +
            "Please try again."
          );
        }

        const name=playlistKey
          ?await stageSongAtPlaylistTop(transaction,user.uid,requestedPlaylist,playlistKey)
          :"";
        transaction.set(songRef, newSong);
        if(radio)transaction.set(doc(db,"enums","rpgRadioStations"),...stationWrite(pageId,radio,FieldPath));
        return name;
      });

      // ====================================
      // SUCCESS
      // ====================================

      console.log(
        "Song saved to Firestore:",
        pageId
      );

      invalidateSongCatalog();
      document.dispatchEvent(new Event("newsletter-queue-changed"));
      form.reset();

      submittedByInput.value = getUsername(
        auth.currentUser
      );

      previewContainer.hidden = true;

      showStatus(
        (playlistName?"Song saved and added to the top of “"+playlistName+"”.":"Song saved.")+
        (radio?" Radio setting saved.":"")+(queuedForNewsletter?" Queued for the next Sunday newsletter. Check Email Campaigns to verify its link.":"")
      );

    } catch (error) {
      console.error(
        "Failed to save song:",
        error
      );

      if(error.songRadioIssue){showStatus(error.message,true);}
      else if(error.playlistIssue==="missing"){
        showStatus("That playlist no longer exists. Choose another playlist or uncheck the option. The song was not saved.",true);
      }else if(error.playlistIssue==="full"){
        showStatus("That playlist is full (1,000 songs). Choose another playlist or uncheck the option. The song was not saved.",true);
      }else{
        showStatus(publicError(error,"PTG-901"),true);
      }

    } finally {
      saving=false;
      saveButton.disabled = albumSelect.disabled;
    }
  });
});

import {mountSongRadio,stationWrite} from "./admin-song-radio.js?v=streaming-date-metadata-1";
import {invalidateSongCatalog} from "./song-data.js";
import {mountSongAudio} from "./admin-song-audio.js";
import {publicError,withErrorCode} from "./site-errors.js";
import {songAlbums,albumRecordMap,fillAlbumSelectors,validatedAlbums,membershipFields,releaseForAlbums} from "./song-albums.js";

import { auth, db } from "./firebase.js";

import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  FieldPath,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

import { verifyStaff } from "./staff-auth.js";
import { cleanLyrics } from "./song-lyrics.js";

// ==========================================
// DATABASE SETTINGS
// ==========================================

const JSON_URL =
  "../audioPlayer/audio/song-details.json";

const MAX_RESULTS = 60;
const TRANSLATION_JSON = "../data/translation.json";

// ==========================================
// HELPERS
// ==========================================

function normalize(text) {
  return String(text ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
}

function slugify(text) {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "song";
}


function getUsername() {
  return "PrincessTG";
}


function getGenre(song) {
  if (typeof song.genre === "string") {
    return song.genre.trim();
  }

  if (Array.isArray(song.genre)) {
    return String(song.genre[0] ?? "").trim();
  }

  if (Array.isArray(song.genres)) {
    return String(song.genres[0] ?? "").trim();
  }

  if (typeof song.genres === "string") {
    return song.genres.split(",")[0].trim();
  }

  return "";
}

function missingLyrics(song) {
  const lyrics = cleanLyrics(
    typeof song.lyrics === "string"
      ? song.lyrics
      : ""
  ).toLowerCase();

  return !lyrics ||
    lyrics === "n/a" ||
    lyrics === "tbd";
}

// ==========================================
// INITIALIZE SONG EDITOR
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

  const $ = id => document.getElementById(id);

  const search = $("edit-song-search");
  const results = $("edit-song-results");
  const searchStatus = $("edit-search-status");

  const editor = $("edit-song-form");
  const source = $("edit-song-source");

  const songIdInput = $("edit-song-id");
  const titleInput = $("edit-song-title");
  const descriptionInput = $("edit-song-description");
  const albumSelect = $("edit-song-album");
  const originalAlbum = $("edit-original-album");
  const albumSelects=[albumSelect,...[2,3].map(i=>$("edit-song-album-"+i))];
  let albumRecords=new Map();

  const genreSelect = $("edit-song-genre");

  const releaseInput = $("edit-song-release");
  const originalDate = $("edit-original-date");

  const submittedByInput =
    $("edit-song-submitted-by");

  const audioInput = $("edit-song-audio");
  const lyricsInput = $("edit-song-lyrics");
  const lyricsCollapsedInput = $("edit-lyrics-collapsed");
  const newsletterQueue = $("edit-newsletter-queue");
  let originalNewsletterQueue = false;
const translationCollapsedInput = $("edit-translation-collapsed");

  // ========================================
  // ENGLISH TRANSLATION CONTROLS
  // ========================================

  const translationCheckbox = $("edit-has-translation");
  const translationContainer = $("edit-translation-container");
  const translationInput = $("edit-song-translation");

  function syncEditTranslation() {
    const enabled = translationCheckbox.checked;

    translationContainer.hidden = !enabled;
    translationInput.disabled = !enabled;
    translationInput.required = enabled;
  }

  translationCheckbox.addEventListener(
    "change",
    syncEditTranslation
  );

  syncEditTranslation();


  const saveButton = $("edit-song-save");
  const saveStatus = $("edit-song-save-status");

  const buttons = {
    all: $("edit-filter-all"),
    noLyrics: $("edit-filter-no-lyrics"),
    noDatabase: $("edit-filter-no-db"),
    either: $("edit-filter-either")
  };

  const refreshButton = $("edit-refresh-songs");

  if (!search || !results || !editor) return;

  // ========================================
  // STATE
  // ========================================

  let allSongs = [];
  let databaseIds = new Set();
  let albumNames = [];
  let legacyTranslations = {};
let originalTitlesById = new Map();

  // Match translations by original song title,
  // ignoring capitalization differences.

  function findLegacyTranslation(...titles) {
    for (const title of titles) {
      if (!title) continue;

      if (
        typeof legacyTranslations[title] === "string"
      ) {
        return legacyTranslations[title];
      }

      const matchingKey = Object.keys(
        legacyTranslations
      ).find(key =>
        normalize(key) === normalize(title)
      );

      if (
        matchingKey &&
        typeof legacyTranslations[matchingKey] === "string"
      ) {
        return legacyTranslations[matchingKey];
      }
    }

    return "";
  }


  let activeFilter = "all";

  let selectedSongId = null;
  let selectedExistsInDatabase = false;
  let invalidLegacyDate = null;

  function showSaveStatus(message, error = false) {
    saveStatus.textContent=error?withErrorCode(message,"PTG-901"):message;
    saveStatus.style.color =
      error ? "#fca5a5" : "#86efac";
  }

  function isInDatabase(song) {
    return databaseIds.has(song.pageId);
  }

  // ========================================
  // VERIFY ADMIN ACCESS
  // ========================================

  try {
    const authorized = await verifyStaff();

    if (!authorized) {
      searchStatus.textContent =
        publicError(null,"PTG-003");
      return;
    }
  } catch (error) {
    console.error(error);

    searchStatus.textContent =
      publicError(error,"PTG-003");

    return;
  }

  // ========================================
  // LOAD JSON AND FIRESTORE SONGS
  // ========================================
  // Firestore fields override JSON fields.
  // JSON-only songs remain searchable.
  // ========================================

  const songAudio=mountSongAudio(editor,titleInput,{edit:true});
  const songRadio=mountSongRadio(editor,genreSelect);
  let saving=false;
  async function loadCatalog() {
    searchStatus.textContent =
      "Loading songs…";

    const [jsonResponse, databaseSnapshot] =
      await Promise.all([
        fetch(JSON_URL, { cache: "no-store" }),

        getDocsFromServer(
          collection(db, "songs")
        )
      ]);

    if (!jsonResponse.ok) {
      throw new Error(
        "Unable to load song-details.json."
      );
    }

    const jsonSongs = await jsonResponse.json();

    // ======================================
    // LOAD LEGACY TRANSLATION.JSON
    // ======================================

    const translationResponse = await fetch(
      TRANSLATION_JSON,
      { cache: "no-store" }
    );

    if (!translationResponse.ok) {
      throw new Error(
        "Unable to load data/translation.json."
      );
    }

    const translationData =
      await translationResponse.json();

    if (
      !translationData ||
      typeof translationData !== "object" ||
      Array.isArray(translationData)
    ) {
      throw new Error(
        "translation.json must contain a title-to-text object."
      );
    }

    legacyTranslations = translationData;


    if (!Array.isArray(jsonSongs)) {
      throw new Error(
        "Song JSON must contain an array."
      );
    }

    const songMap = new Map();
    originalTitlesById = new Map();

    // ======================================
    // FIRST: LEGACY JSON RECORDS
    // ======================================

    for (const song of jsonSongs) {
      if (!song || !song.title) continue;

      const id = String(
        song.pageId || slugify(song.title)
      ).trim();

      originalTitlesById.set(id, song.title);
      songMap.set(id, {
        ...song,
        pageId: id
      });
    }

    // ======================================
    // SECOND: FIRESTORE OVERRIDES
    // ======================================

    databaseIds = new Set();

    for (const document of databaseSnapshot.docs) {
      const id = document.id;

      databaseIds.add(id);

      songMap.set(id, {
        ...(songMap.get(id) || {}),
        ...document.data(),
        pageId: id
      });
    }

    allSongs = [...songMap.values()]
      .filter(song =>
        typeof song.title === "string" &&
        song.title.trim()
      )
      .sort((a, b) =>
        a.title.localeCompare(b.title, undefined, {
          sensitivity: "base",
          numeric: true
        })
      );

    renderResults();
  }

  // ========================================
  // FILTER SONGS
  // ========================================

  function matchesFilter(song) {
    const noLyrics = missingLyrics(song);
    const noDatabase = !isInDatabase(song);

    switch (activeFilter) {

      case "noLyrics":
        return noLyrics;

      case "noDatabase":
        return noDatabase;

      case "either":
        return noLyrics || noDatabase;

      default:
        return true;
    }
  }

  function setFilter(filter) {
    activeFilter = filter;

    for (const [name, button] of
      Object.entries(buttons)) {

      if (!button) continue;

      button.classList.toggle(
        "active",
        name === filter
      );
    }

    renderResults();
  }

  // ========================================
  // LIVE SEARCH RESULTS
  // ========================================

  function renderResults() {

    const query = normalize(search.value);

    const filtered = allSongs.filter(song => {

      const titleMatches = normalize(
        song.title
      ).includes(query);

      return titleMatches && matchesFilter(song);
    });

    const fragment =
      document.createDocumentFragment();

    for (const song of filtered.slice(0, MAX_RESULTS)) {

      const item = document.createElement("li");
      const button = document.createElement("button");

      button.type = "button";

      const name = document.createElement("strong");
      name.textContent = song.title;

      const note = document.createElement("span");
      note.className = "edit-result-note";

      const labels = [];

      if (!isInDatabase(song)) {
        labels.push("Needs saving");
      } else {
        labels.push("Saved");
      }

      if (missingLyrics(song)) {
        labels.push("Missing lyrics");
      }

      note.textContent = labels.join(" • ");

      button.append(name, note);

      button.addEventListener("click", () => {
        selectSong(song.pageId);
      });

      item.appendChild(button);
      fragment.appendChild(item);
    }

    results.replaceChildren(fragment);

    const missingCount =
      allSongs.filter(missingLyrics).length;

    const notInDatabaseCount =
      allSongs.filter(song =>
        !isInDatabase(song)
      ).length;

    searchStatus.textContent =
      `${filtered.length} matches` +
      (filtered.length > MAX_RESULTS
        ? ` (showing first ${MAX_RESULTS})`
        : "") +
      ` | ${missingCount} missing lyrics` +
      ` | ${notInDatabaseCount} not saved`;
  }

  search.addEventListener(
    "input",
    renderResults
  );

  buttons.all.addEventListener(
    "click",
    () => setFilter("all")
  );

  buttons.noLyrics.addEventListener(
    "click",
    () => setFilter("noLyrics")
  );

  buttons.noDatabase.addEventListener(
    "click",
    () => setFilter("noDatabase")
  );

  buttons.either.addEventListener(
    "click",
    () => setFilter("either")
  );

  refreshButton.addEventListener(
    "click",
    async () => {
      try {
        await loadCatalog();
      } catch (error) {
        searchStatus.textContent =
          publicError(error,"PTG-901");
      }
    }
  );

  // ========================================
  // LOAD CURRENT ALBUM ENUM
  // ========================================

  async function loadAlbumNames() {
    const [snapshot,rich]=await Promise.all([getDocFromServer(doc(db,"enums","albums")),getDocsFromServer(collection(db,"albums"))]);
    albumRecords=albumRecordMap(rich);

    if (!snapshot.exists()) {
      throw new Error(
        "Missing enums/albums document."
      );
    }

    const values = snapshot.data().values;

    if (!Array.isArray(values)) {
      throw new Error(
        "Album enum must contain a values array."
      );
    }

    albumNames = [
      ...new Set(
        values.filter(
          album =>
            typeof album === "string" &&
            album.trim()
        ).map(album => album.trim())
      )
    ].sort((a, b) => a.localeCompare(b));
  }

  // ========================================
  // POPULATE ALBUM DROPDOWN
  // ========================================

  function previewRelease(){
    $("edit-song-album-release-preview").textContent="Earliest song release: "+releaseForAlbums(albumSelects.map(s=>s.value).filter(Boolean),releaseInput.value,albumRecords);
  }
  albumSelects.forEach(s=>s.addEventListener("change",previewRelease));
  releaseInput.addEventListener("input",previewRelease);
  function populateAlbumDropdown(song){
    fillAlbumSelectors(albumSelects,albumNames,songAlbums(song));
    originalAlbum.textContent="Choose a primary album or Single, and up to two additional albums.";
  }
  window.addEventListener("princesstg:albums-updated",async()=>{
    if(!selectedSongId)return;
    const selected=albumSelects.map(s=>s.value);
    try{await loadAlbumNames();fillAlbumSelectors(albumSelects,albumNames,selected);previewRelease();}
    catch(error){showSaveStatus(publicError(error,"PTG-901"),true);}
  });

  // ========================================
  // POPULATE GENRE DROPDOWN
  // ========================================
  // Copies options from the working Add Song
  // genre dropdown so both use the same list.
  // ========================================

  function populateGenreDropdown(currentGenre) {

    const addSongGenre =
      document.getElementById("song-genre");

    const genreOptions = new Map();

    for (const option of
      Array.from(addSongGenre?.options || [])) {

      if (!option.value.trim()) continue;

      genreOptions.set(option.value, {
        value: option.value,
        label: option.textContent.trim()
      });
    }

    const globalGenres =
      window.PrincessTGGenres;

    if (Array.isArray(globalGenres)) {
      for (const genre of globalGenres) {
        if (typeof genre !== "string") continue;

        genreOptions.set(genre, {
          value: genre,
          label: genre
        });
      }
    }

    genreSelect.replaceChildren(
      new Option("Select Genre", "")
    );

    for (const option of genreOptions.values()) {
      genreSelect.add(
        new Option(
          option.label,
          option.value
        )
      );
    }

    // Preserve a legacy genre even if it
    // isn't in the current genre list.
    if (
      currentGenre &&
      !genreOptions.has(currentGenre)
    ) {
      genreSelect.add(
        new Option(
          `${currentGenre} (existing)`,
          currentGenre
        )
      );
    }

    genreSelect.value = currentGenre || "";
  }

  // ========================================
  // OPEN SELECTED SONG
  // ========================================

  async function selectSong(id) {
    if(saving||songAudio.isBusy())return;
    const cached = allSongs.find(
      song => song.pageId === id
    );

    if (!cached) return;

    editor.hidden = true;
    selectedSongId = null;

    searchStatus.textContent =
      `Loading "${cached.title}"...`;

    try {
      const [snapshot] = await Promise.all([
        getDocFromServer(
          doc(db, "songs", id)
        ),
        loadAlbumNames()
      ]);

      selectedExistsInDatabase =
        snapshot.exists();

      const song = snapshot.exists()
        ? {
            ...cached,
            ...snapshot.data(),
            pageId: id
          }
        : cached;

      selectedSongId = id;

      // ====================================
      // POPULATE TEXT FIELDS
      // ====================================

      songIdInput.value = id;
      originalNewsletterQueue = snapshot.exists() && snapshot.data().newsletterQueued === true;
      newsletterQueue.checked = originalNewsletterQueue;

      titleInput.value = song.title || "";

      descriptionInput.value =
        song.description || "";

      populateAlbumDropdown(song);

      const genre = getGenre(song);

      populateGenreDropdown(genre);

      lyricsInput.value =
        typeof song.lyrics === "string"
          ? song.lyrics
          : "";

          lyricsCollapsedInput.checked =
  song.lyricsCollapsed !== false;

translationCollapsedInput.checked =
  song.translationCollapsed !== false;


      // ====================================
      // DETECT EXISTING ENGLISH TRANSLATION
      // ====================================

      const originalTitle =
        originalTitlesById.get(id) || song.title;

      const jsonTranslation = findLegacyTranslation(
        originalTitle,
        song.title
      );

      // Firestore takes priority over JSON.
      // An empty Firestore string means the
      // translation was intentionally disabled.

      const currentTranslation =
        typeof song.translation === "string"
          ? song.translation
          : jsonTranslation;

      // Populate the translation textarea.
      translationInput.value = currentTranslation;

      // Automatically activate the checkbox
      // when a translation is present.
      translationCheckbox.checked =
        currentTranslation.trim().length > 0;

      // Show or hide the textarea.
      syncEditTranslation();


      // ====================================
      // RELEASE DATE
      // ====================================

      const existingDate = String(song.originalReleaseDate ?? song.releaseDate ?? "").trim();

      const isISODate =
        /^\d{4}-\d{2}-\d{2}$/.test(existingDate);

      releaseInput.value = isISODate
        ? existingDate
        : "";

      invalidLegacyDate =
        existingDate &&
        existingDate.toLowerCase() !== "tbd" &&
        !isISODate
          ? existingDate
          : null;

      originalDate.textContent =
        invalidLegacyDate
          ? `Original date: "${invalidLegacyDate}". Select a valid date before saving.`
          : "Streaming date is metadata only; it does not control website access or radio.";
      previewRelease();

      // ====================================
      // DISPLAY AUTHOR AND AUDIO REFERENCE
      // ====================================

      submittedByInput.value = "PrincessTG";

      audioInput.value =
        song.audio?.storagePath ||
        song.file ||
        "No audio reference in song details";

      // ====================================
      // DISPLAY DATABASE SOURCE
      // ====================================

      songAudio.reset(song);
      songRadio.reset(song);
      source.textContent =
        selectedExistsInDatabase
          ? "Saved song"
          : "Imported song. Save to update it.";

      showSaveStatus("");

      editor.hidden = false;

      searchStatus.textContent =
        `Editing: ${song.title}`;

      editor.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    } catch (error) {
      console.error(
        "Failed to load selected song:",
        error
      );

      searchStatus.textContent =
        publicError(error,"PTG-901");
    }
  }

  // ========================================
  // SAVE EDITED SONG
  // ========================================

  editor.addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedSongId||saving||songAudio.isBusy()) return;
    saving=true;
    saveButton.disabled = true;
    showSaveStatus("Saving song...");

    try {
      // ====================================
      // VERIFY ADMIN ROLE AGAIN
      // ====================================

      const authorized = await verifyStaff();

      const user = auth.currentUser;

      if (!authorized || !user) {
        throw new Error(
          publicError(null,"PTG-003")
        );
      }

      // ====================================
      // VALIDATE EDITED VALUES
      // ====================================

      const title = titleInput.value.trim();

      const description =
        descriptionInput.value.trim();

      const names=validatedAlbums(albumSelects.map(s=>s.value),albumNames);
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
          "Enter a translation or uncheck the option."
        );
      }

      if (translation.length > 100000) {
        throw new Error(
          "Translation cannot exceed 100,000 characters."
        );
      }


      if (!title) {
        throw new Error("Title is required.");
      }

      if (!genre) {
        throw new Error(
          "Genre is required."
        );
      }

      if (genre.length > 150) {
        throw new Error(
          "Genre is too long."
        );
      }

      if (!lyrics) {
        throw new Error(
          "Add lyrics before saving."
        );
      }

      if (
        invalidLegacyDate &&
        !releaseInput.value
      ) {
        throw new Error(
          "Select a valid release date. " +
          `Original value was "${invalidLegacyDate}".`
        );
      }

      const id = selectedSongId;

      const songRef = doc(
        db,
        "songs",
        id
      );

      // ====================================
      // FIELDS THAT THE EDITOR MAY CHANGE
      // ====================================

const radioIntent=songRadio.intent(genre,{audioChanged:songAudio.hasNewUpload()});
const audioFields=await songAudio.prepare(title,id);
const {radio,...radioFields}=await songRadio.prepare(radioIntent,audioFields,songAudio,title);
const desiredNewsletterQueue = newsletterQueue.checked;
const queueChanged = desiredNewsletterQueue !== originalNewsletterQueue;
const changes = {
  ...audioFields,
  ...radioFields,
  ...(queueChanged ? {newsletterQueued:desiredNewsletterQueue} : {}),
  title,
  description,
  ...membershipFields(names),
  genre,
  originalReleaseDate,
  releaseDate,
  lyrics,
  translation,
  lyricsCollapsed: lyricsCollapsedInput.checked,
  translationCollapsed: translationCollapsedInput.checked,
  updatedAt: serverTimestamp()
};

      // ====================================
      // ATOMIC CREATE OR UPDATE
      // ====================================

      await runTransaction(db, async transaction => {

        const snapshot = await transaction.get(
          songRef
        );

        // If another administrator changed
        // whether this record exists, reload
        // rather than overwriting blindly.

        if (
          snapshot.exists() !==
          selectedExistsInDatabase
        ) {
          throw new Error(
            "Song database status changed. " +
            "Refresh and select it again."
          );
        }

        if (snapshot.exists()) {

          // Existing database record:
          // update only editable fields.
          // This preserves submittedBy,
          // createdAt, audio, and other fields.

          transaction.update(
            songRef,
            changes
          );

        } else {

          // JSON-only song:
          // create the Firestore document
          // using the same song ID.

          transaction.set(songRef, {
            ...changes,

            pageId: id,

            submittedBy: {
              uid: user.uid,
              username: getUsername(user)
            },

            createdAt: serverTimestamp()
          });

        }
        if(radio)transaction.set(doc(db,"enums","rpgRadioStations"),...stationWrite(id,radio,FieldPath));
      });

      // ====================================
      // SUCCESS
      // ====================================

      invalidateSongCatalog();
      document.dispatchEvent(new Event("newsletter-queue-changed"));
      const wasImported =
        !selectedExistsInDatabase;

      selectedExistsInDatabase = true;
      if(queueChanged)originalNewsletterQueue = desiredNewsletterQueue;
      invalidLegacyDate = null;

      if (wasImported) {
        submittedByInput.value =
          getUsername(user);
      }

      source.textContent =
        "Saved song";

      originalDate.textContent =
        "Streaming date is metadata only; it does not control website access or radio.";

      albumRecords=freshRecords;
      previewRelease();
      lyricsInput.value = lyrics;
      if(changes.file)audioInput.value=changes.file;
      songRadio.savedSong({pageId:id,title,file:changes.file??audioInput.value},radio);
      songAudio.reset({...allSongs.find(s=>s.pageId===id),...audioFields,title,pageId:id});

      showSaveStatus(
        wasImported
          ? `Song imported into Firestore as songs/${id}!${originalNewsletterQueue ? " Queued for next Sunday." : ""}`
          : `Song "${title}" updated successfully!${radio ? " Radio setting saved." : ""}${originalNewsletterQueue ? " Queued for next Sunday." : queueChanged ? " Removed from newsletter queue." : ""}`
      );

      // Refresh filters so an imported song
      // disappears from "Not in Database".
      try {
        await loadCatalog();
      } catch (refreshError) {
        console.warn(
          "Song saved but list refresh failed:",
          refreshError
        );

        searchStatus.textContent =
          "Song saved. Refresh the list to see its new status.";
      }

    } catch (error) {
      console.error(
        "Failed to save edited song:",
        error
      );

      showSaveStatus(
        error.songRadioIssue?error.message:publicError(error,"PTG-901"),
        true
      );

    } finally {
      saving=false;
      saveButton.disabled = false;
    }
  });

  // ========================================
  // INITIAL CATALOG LOAD
  // ========================================

  try {
    await loadCatalog();
    setFilter("all");

  } catch (error) {
    console.error(
      "Song catalog failed:",
      error
    );

    searchStatus.textContent =
      publicError(error,"PTG-901");
  }
});

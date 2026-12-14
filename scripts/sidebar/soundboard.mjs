const MODULE = "evil-toolbox";
const KEY = "soundboardFavorites";
const LISTS = "playlistFavorites";
const QUERY = MODULE + ".soundboard";
const playing = new Map();
const boards = new Set();
const keyFor = (user, mode, id) => [user.id, mode, id].join(":");

function paintPlayback() {
  for (const board of boards) {
    if (!board.isConnected) { boards.delete(board); continue; }
    for (const button of board.querySelectorAll("button[data-fx][data-id]")) {
      const {fx, id} = button.dataset;
      const active = playing.has(keyFor(game.user, fx, id));
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("i").className = "fa-solid " + (active ? "fa-stop" : fx === "preview" ? "fa-headphones" : "fa-play");
    }
  }
}
const stars = new Set();
let writes = Promise.resolve();

function favorites(key = KEY) {
  const ids = game.user.getFlag(MODULE, key);
  return Array.isArray(ids) ? ids : [];
}

function track(id) {
  const [playlist, sound] = id.split("/");
  return game.playlists.get(playlist)?.sounds.get(sound);
}

export function boardContext() {
  if (!game.user?.isGM) return [];
  return favorites().flatMap(id => {
    const sound = track(id);
    return sound ? [{id, name:sound.name, playlist:sound.parent.name}] : [];
  });
}

function playlistState(list) {
  const modes = CONST.PLAYLIST_MODES;
  const disabled = !list.isOwner || list.mode === modes.DISABLED;
  const skip = [modes.SEQUENTIAL, modes.SHUFFLE].includes(list.mode);
  return {id:list.id, name:list.name, playing:list.playing, disabled, skip,
    canSkip:skip && list.playing && !disabled};
}

export function playlistContext() {
  if (!game.user?.isGM) return [];
  return favorites(LISTS).map(id => game.playlists.get(id)).filter(Boolean).map(playlistState);
}

// Delegate to the same document methods as PlaylistDirectory, never the FX channel.
export async function controlPlaylist(action, id) {
  if (!game.user?.isGM || !favorites(LISTS).includes(id)) return;
  const list = game.playlists.get(id);
  if (!list) return;
  const state = playlistState(list);
  if (state.disabled) return;
  if (action === "next" && state.canSkip) return list.playNext(null, {direction:1});
  if (action === "toggle") return list.playing ? list.stopAll() : list.playAll();
}

function paintStars() {
  const selected = new Set(favorites());
  const lists = new Set(favorites(LISTS));
  for (const button of stars) {
    if (!button.isConnected) { stars.delete(button); continue; }
    const playlist = button.dataset.favoriteKey === LISTS;
    const on = (playlist ? lists : selected).has(button.dataset.fxStar);
    button.classList.toggle("fa-solid", on);
    button.classList.toggle("fa-regular", !on);
    button.setAttribute("aria-pressed", String(on));
    button.title = playlist
      ? game.i18n.localize(on ? "EVIL_TOOLBOX.List.Remove" : "EVIL_TOOLBOX.List.Add")
      : game.i18n.localize(on ? "EVIL_TOOLBOX.FX.Remove" : "EVIL_TOOLBOX.FX.Add");
    button.setAttribute("aria-label", button.title);
  }
}

function addStars(app, root) {
  if (!game.user.isGM) return;
  function star(id, key) {
    const resolve = key === LISTS ? value => game.playlists.get(value) : track;
    const button = root.ownerDocument.createElement("button");
    button.type = "button";
    button.className = "inline-control icon fa-star evil-fx-star";
    button.dataset.fxStar = id;
    button.dataset.favoriteKey = key;
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      writes = writes.then(async () => {
        if (!game.user.isGM || !resolve(id)) return;
        const ids = new Set(favorites(key).filter(resolve));
        if (!ids.delete(id)) ids.add(id);
        await game.user.setFlag(MODULE, key, [...ids]);
        paintStars();
      }).catch(report);
    });
    stars.add(button);
    return button;
  }
  for (const row of root.querySelectorAll("li.sound[data-playlist-id][data-sound-id]")) {
    const note = row.querySelector(":scope > header > i.fa-music");
    if (note) note.replaceWith(star(row.dataset.playlistId + "/" + row.dataset.soundId, KEY));
  }
  for (const row of root.querySelectorAll("li[data-entry-id] > header.playlist-header > .playlist-controls")) {
    if (row.querySelector(".evil-fx-star")) continue;
    const id = row.closest("[data-entry-id]").dataset.entryId;
    row.prepend(star(id, LISTS));
  }
  paintStars();
}

// Keep independent sounds even if a playlist is already playing the same file.
export async function receiveFX(data, {user}) {
  if (!user?.isGM) return false;
  const key = keyFor(user, data.mode ?? "play", data.id);
  if (data.action === "stopOne") {
    const sound = playing.get(key);
    playing.delete(key);
    paintPlayback();
    await sound?.stop();
    return true;
  }
  if (data.action === "stop") {
    const sounds = [...playing.values()];
    playing.clear();
    paintPlayback();
    await Promise.all(sounds.map(sound => sound.stop()));
    return true;
  }
  if (data.action !== "play" || !data.src) return false;
  const sound = game.audio.create({src:data.src, context:game.audio.interface, singleton:false});
  const previous = playing.get(key);
  playing.set(key, sound);
  paintPlayback();
  const forget = () => {
    if (playing.get(key) !== sound) return;
    playing.delete(key);
    paintPlayback();
  };
  sound.addEventListener("end", forget, {once:true});
  try {
    if (previous) await previous.stop();
    await sound.load();
    if (playing.get(key) !== sound) return true;
    if (!sound.loaded) throw new Error("FX load failed");
    await sound.play({volume:data.volume, loop:false});
    return true;
  } catch (error) {
    forget();
    throw error;
  }
}

export async function triggerFX(action, id) {
  if (!game.user?.isGM) return;
  if (!["play", "preview", "stop"].includes(action)) return;
  let data = {action:"stop"};
  if (action !== "stop" && playing.has(keyFor(game.user, action, id))) {
    data = {action:"stopOne", mode:action, id};
  } else if (action !== "stop") {
    const sound = favorites().includes(id) && track(id);
    if (!sound?.path) throw new Error("Missing favorite");
    data = {action:"play", mode:action, id, src:sound.path, volume:sound.volume ?? 1};
  }
  const local = receiveFX(data, {user:game.user});
  if (action === "preview") return local;
  const others = game.users.filter(u => u.active && u.id !== game.user.id);
  const results = await Promise.allSettled([local, ...others.map(u => u.query(QUERY, data))]);
  const failure = results.find(r => r.status === "rejected" || !r.value);
  if (failure) throw failure.reason ?? new Error("FX rejected");
}

function report(error) {
  console.warn("evil-toolbox | Soundboard", error);
  ui.notifications.warn(game.i18n.localize("EVIL_TOOLBOX.FX.Error"));
}

export function bindBoard(root) {
  root.querySelector(".evil-playlist-board")?.addEventListener("click", event => {
    const button = event.target.closest("button[data-list-action]");
    if (!button || button.disabled) return;
    button.disabled = true;
    void controlPlaylist(button.dataset.listAction, button.dataset.id)
      .catch(report).finally(() => { button.disabled = false; });
  });
  const board = root.querySelector('[data-section="fx"]');
  if (!board) return;
  boards.add(board);
  paintPlayback();
  board.addEventListener("click", event => {
    const control = event.target.closest("button[data-fx]");
    if (control) void triggerFX(control.dataset.fx, control.dataset.id).catch(report);
  });
}

export function registerBoard(refresh) {
  CONFIG.queries[QUERY] = receiveFX;
  Hooks.on("renderPlaylistDirectory", addStars);
  Hooks.on("updateUser", user => {
    if (user.isSelf && game.user.isGM) paintStars();
  });
  Hooks.on("updatePlaylist", (list, change) => {
    if ("name" in change || (game.user.isGM && favorites(LISTS).includes(list.id))) refresh();
  });
  for (const hook of ["deletePlaylist", "deletePlaylistSound"]) Hooks.on(hook, refresh);
  Hooks.on("updatePlaylistSound", (_, change) => { if ("name" in change || "playing" in change) refresh(); });
}

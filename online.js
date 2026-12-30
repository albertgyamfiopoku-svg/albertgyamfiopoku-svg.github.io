/* Connects SKIIDO to Firebase (Cloud Firestore and anonymous sign-in).
   It exposes the small database, user and room interface the game page already uses. */
(function () {
  var cfg = window.SKIIDO_FIREBASE;
  var ready = cfg && cfg.apiKey && String(cfg.apiKey).indexOf('PASTE') !== 0 && window.firebase;
  if (!ready) {
    window.SKIIDO_SETUP_MISSING = true;
    window.claude = { use: function () { return Promise.resolve(null); } };
    return;
  }
  firebase.initializeApp(cfg);
  var auth = firebase.auth();
  var fs = firebase.firestore();

  function fail(e) {
    var c = e && e.code;
    var code = 'unavailable';
    if (c === 'permission-denied' || c === 'failed-precondition' || c === 'not-found' || c === 'invalid-argument') code = 'invalid_argument';
    else if (c === 'resource-exhausted') code = 'resource_exhausted';
    throw { code: code, message: (e && e.message) || 'error' };
  }
  /* Firestore refuses a list inside a list (the game keeps each hand as one).
     Inner lists are stored as {__a: [...]} and turned back into lists when read. */
  function plain(v) {
    if (!v || typeof v !== 'object') return false;
    var p = Object.getPrototypeOf(v);
    return p === null || (p.constructor && p.constructor.name === 'Object');
  }
  function enc(v) {
    if (Array.isArray(v)) return v.map(function (x) { return Array.isArray(x) ? { __a: enc(x) } : enc(x); });
    if (plain(v)) {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = enc(v[k]); });
      return o;
    }
    return v;
  }
  function dec(v) {
    if (Array.isArray(v)) return v.map(dec);
    if (plain(v)) {
      var keys = Object.keys(v);
      if (keys.length === 1 && keys[0] === '__a' && Array.isArray(v.__a)) return dec(v.__a);
      var o = {};
      keys.forEach(function (k) { o[k] = dec(v[k]); });
      return o;
    }
    return v;
  }
  function mapErr(e) {
    try { fail(e); } catch (x) { return x; }
  }
  function meta(s) { return { fromCache: !!s.metadata.fromCache, hasPendingWrites: !!s.metadata.hasPendingWrites }; }
  function wrapDoc(d) {
    return { id: d.id, exists: d.exists, data: function () { return d.exists ? dec(d.data()) : undefined; }, metadata: meta(d) };
  }
  function wrapQuery(q) {
    return { docs: q.docs.map(wrapDoc), size: q.size, empty: q.empty, metadata: meta(q) };
  }

  function lease(ref, o) {
    var ttl = Math.min(600000, Math.max(1000, o.ttlMs || 30000));
    return fs.runTransaction(function (tx) {
      return tx.get(ref).then(function (s) {
        var d = s.exists ? s.data() : {};
        var l = d._lease, now = Date.now();
        if (l && l.holder !== o.holder && l.expires > now) {
          return { acquired: false, expiresAt: new Date(l.expires).toISOString() };
        }
        var exp = now + ttl;
        tx.set(ref, Object.assign({ _lease: { holder: o.holder, expires: exp } }, enc(o.data || {})), { merge: true });
        return { acquired: true, expiresAt: new Date(exp).toISOString(), holder: o.holder };
      });
    }).catch(fail);
  }

  function query(q) {
    return {
      where: function (f, op, v) { return query(q.where(f, op, v)); },
      orderBy: function (f, d) { return query(q.orderBy(f, d || 'asc')); },
      limit: function (n) { return query(q.limit(n)); },
      get: function () { return q.get().then(wrapQuery).catch(fail); },
      onSnapshot: function (next, err) {
        return q.onSnapshot({ includeMetadataChanges: true }, function (s) { next(wrapQuery(s)); }, function (e) { if (err) err(mapErr(e)); });
      }
    };
  }
  function colRef(path) {
    var c = fs.collection(path);
    var q = query(c);
    q.path = path;
    q.doc = function (id) { return docRef(path + '/' + (id || c.doc().id)); };
    q.add = function (data) { return c.add(enc(data)).then(function (r) { return docRef(path + '/' + r.id); }).catch(fail); };
    return q;
  }
  function docRef(path) {
    var r = fs.doc(path);
    return {
      id: r.id, path: path,
      get: function () { return r.get().then(wrapDoc).catch(fail); },
      set: function (d) { return r.set(enc(d)).catch(fail); },
      update: function (d) { return r.update(enc(d)).catch(fail); },
      delete: function () { return r.delete().catch(fail); },
      acquire: function (o) { return lease(r, o); },
      onSnapshot: function (next, err) {
        return r.onSnapshot({ includeMetadataChanges: true }, function (s) { next(wrapDoc(s)); }, function (e) { if (err) err(mapErr(e)); });
      },
      collection: function (p) { return colRef(path + '/' + p); }
    };
  }
  var db = { doc: docRef, collection: colRef };

  var uidPromise = null;
  function signIn() {
    if (!uidPromise) {
      uidPromise = new Promise(function (resolve, reject) {
        var off = auth.onAuthStateChanged(function (u) {
          if (u) { off(); resolve(u.uid); }
          else auth.signInAnonymously().catch(function (e) { off(); reject(e); });
        });
      });
    }
    return uidPromise;
  }
  var user = {
    id: function () { return signIn().catch(function () { return null; }); },
    can: function () { return Promise.resolve(true); },
    isOwner: function () { return Promise.resolve(false); },
    canEdit: function () { return Promise.resolve(false); },
    deleteAccount: function () {
      var u = auth.currentUser;
      return u && u.delete ? u.delete() : Promise.resolve();
    }
  };

  window.claude = {
    use: function (name) {
      if (name === 'db') return Promise.resolve(db);
      if (name === 'user') return Promise.resolve(user);
      return Promise.resolve(null);
    }
  };
})();

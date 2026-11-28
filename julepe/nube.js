// Julepe · nube (Firebase, mismo proyecto que Mi Chinchorro): entrar con Google, subir tus cuentas y leer los récords.
// La sesión de Google es la misma que en Mi Chinchorro (mismo sitio), así que si entraste allí, aquí ya estás dentro.
// Tus cuentas del julepe van en el MISMO documento que las del chinchón (jugadores/{uid}), pero en su propio campo
// «julepe», que se cambia entero con updateDoc sin tocar lo demás (Mi Chinchorro, desde v65, lo conserva al subir lo suyo).
'use strict';
(() => {
  const CFG = {
    apiKey: "AIzaSyDoIPykr9tW7qSAVVniWAGuhnxCzm3-oak",
    authDomain: "michinchorro.firebaseapp.com",
    projectId: "michinchorro",
    storageBucket: "michinchorro.firebasestorage.app",
    messagingSenderId: "167915556831",
    appId: "1:167915556831:web:1e55307f16f38d15677e6a"
  };
  const B = 'https://www.gstatic.com/firebasejs/13.4.0/';
  let fb = null, usuario = null, cargando = null;
  function cargar() {
    if (cargando) return cargando;
    cargando = (async () => {
      const [app, auth, fs] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
      const a = app.initializeApp(CFG);
      const au = auth.getAuth(a); au.languageCode = 'es';
      fb = { auth, fs, au, db: fs.getFirestore(a) };
      await new Promise(res => auth.onAuthStateChanged(au, u => { usuario = u; window.dispatchEvent(new CustomEvent('nube')); if (u) subir().catch(e => console.warn('subir julepe', e)); res(); }));
      return fb;
    })();
    cargando.catch(() => { cargando = null; });
    return cargando;
  }
  async function entrar() { const f = await cargar(); const p = new f.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await f.auth.signInWithPopup(f.au, p); }
  async function salir() { const f = await cargar(); await f.auth.signOut(f.au); try { localStorage.removeItem('mc-nube'); } catch (e) { } }
  function miAparato() {
    let id = null; try { id = localStorage.getItem('mc-aparato'); } catch (e) { }
    if (!id) { id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); try { localStorage.setItem('mc-aparato', id); } catch (e) { } }
    return id;
  }
  let subiendo = null;
  async function subir() {
    if (!usuario || !fb) return;
    if (subiendo) return subiendo;
    subiendo = (async () => {
      const ref = fb.fs.doc(fb.db, 'jugadores', usuario.uid);
      let previo = null; try { const s = await fb.fs.getDoc(ref); previo = s.exists() ? s.data() : null; } catch (e) { }
      const j = window.mezclarJulepe(previo && previo.julepe, miAparato());
      if (previo) await fb.fs.updateDoc(ref, { julepe: j, actualizado: fb.fs.serverTimestamp() });
      else await fb.fs.setDoc(ref, { nombre: j.nombre, avatar: j.avatar, julepe: j, actualizado: fb.fs.serverTimestamp() });
      window.__cuentaJ = j.aparatos; window.dispatchEvent(new CustomEvent('cuenta'));
    })();
    try { return await subiendo; } finally { subiendo = null; }
  }
  async function records() {
    const f = await cargar(); if (!usuario) throw new Error('sin sesión');
    const s = await f.fs.getDocs(f.fs.query(f.fs.collection(f.db, 'jugadores'), f.fs.limit(300)));
    return s.docs.map(x => Object.assign({ id: x.id }, x.data()));
  }
  window.Nube = { cargar, entrar, salir, subir, records, get usuario() { return usuario; } };
  try { if (localStorage.getItem('mc-nube') === '1' && navigator.onLine) cargar().catch(() => { }); } catch (e) { }
})();

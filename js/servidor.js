// Servidor Linux simulado. No ejecuta nada real: cada orden lee o cambia este estado.
const ATACANTE = '203.0.113.7'; // dirección reservada para documentación
const VIEJO = '/var/log/odoo/odoo.log.1';
const SERVICIOS = { odoo: 'Odoo, sistema de la escuela', postgresql: 'PostgreSQL, base de datos', nginx: 'Nginx, servidor web', ssh: 'OpenSSH, acceso remoto' };
const AYUDA = `Revisar    systemctl status odoo · journalctl -u odoo · df -h · du -sh /var/log/* · free -h · uptime
Archivos   ls · cat · head · tail · grep · pwd
Corregir   sudo systemctl restart odoo · sudo rm ARCHIVO
Seguridad  sudo tail /var/log/auth.log · sudo ufw status · sudo ufw insert 1 deny from IP
Respaldar  pg_dump escuela > /respaldos/escuela.sql · rsync -a /respaldos/ nas:/respaldos/
Otros      history · clear · whoami · hostname · uname -a
Puedes unir órdenes con |, por ejemplo: sudo cat /var/log/auth.log | grep Failed`;

export class Servidor {
  constructor() {
    this.odoo = false; this.viejo = true; this.reglas = ['22/tcp ALLOW Anywhere', '443/tcp ALLOW Anywhere'];
    this.respaldo = false; this.copia = false; this.historial = []; this.vistas = new Set();
  }

  get usado() { return this.viejo ? 60 : 27; }
  get lleno() { return this.usado >= 60; }
  get bloqueada() {
    const i = this.reglas.findIndex((r) => r === `Anywhere DENY ${ATACANTE}`);
    return i >= 0 && i < this.reglas.findIndex((r) => r.startsWith('22/tcp'));
  }

  get misiones() {
    return [
      { id: 'servicio', titulo: 'El sistema de la escuela no abre', texto: 'Encuentra por qué se detuvo y vuelve a ponerlo en marcha.', hecha: this.odoo },
      { id: 'acceso', titulo: 'Alguien prueba contraseñas', texto: 'Busca en los registros desde qué dirección y bloquéala.', hecha: this.bloqueada },
      { id: 'respaldo', titulo: 'Falta el respaldo de hoy', texto: 'Respalda la base de datos y guarda una copia fuera del servidor.', hecha: this.respaldo && this.copia },
    ];
  }

  /** Siguiente orden útil y el motivo, según lo que ya se revisó. */
  pista() {
    const v = (x) => this.vistas.has(x);
    if (!this.odoo) {
      if (!v('estado')) return ['systemctl status odoo', 'Primero pregunta al sistema qué le pasó al servicio.'];
      if (this.viejo && !v('df')) return ['df -h', 'El servicio dice que no hay espacio. Compruébalo.'];
      if (this.viejo && !v('du')) return ['sudo du -sh /var/log/odoo/*', 'El disco está lleno. Busca qué ocupa tanto.'];
      if (this.viejo) return [`sudo rm ${VIEJO}`, 'Es un registro viejo, ya cerrado. Borrarlo no afecta al servicio.'];
      return ['sudo systemctl restart odoo', 'Ya hay espacio. Ahora sí puede iniciar.'];
    }
    if (!this.bloqueada) return v('auth') ? [`sudo ufw insert 1 deny from ${ATACANTE}`, 'La regla va primero: el cortafuegos obedece la primera que coincide.'] : ['sudo tail /var/log/auth.log', 'Aquí queda cada intento de entrar.'];
    if (!this.respaldo) return ['pg_dump escuela > /respaldos/escuela.sql', 'Saca una copia completa de la base de datos.'];
    if (!this.copia) return ['rsync -a /respaldos/ nas:/respaldos/', 'Un respaldo en el mismo servidor se pierde con él.'];
    return null;
  }

  archivos() {
    const f = {
      '/etc/hostname': 'servidor-demo',
      '/etc/os-release': 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nID=debian',
      '/home/luis/LEEME.txt': 'Servidor ficticio. Escribe "ayuda" para ver las órdenes disponibles.',
      '/var/log/odoo/odoo.log': this.odoo ? 'INFO escuela odoo.service.server: HTTP service (werkzeug) running on servidor-demo:8069' : 'ERROR escuela odoo.service.server: [Errno 28] No space left on device',
      '/var/log/auth.log': [1, 3, 6, 8, 11].map((s) => `feb 02 08:41:${String(s).padStart(2, '0')} servidor-demo sshd[914]: Failed password for invalid user admin from ${ATACANTE} port 5${s}022 ssh2`).join('\n') + '\nfeb 02 08:55:40 servidor-demo sshd[951]: Accepted publickey for luis from 198.51.100.20 port 50212 ssh2',
    };
    if (this.viejo) f[VIEJO] = 'INFO escuela odoo.modules.loading: registro del mes pasado (33 GB)';
    if (this.respaldo) f['/respaldos/escuela.sql'] = '-- PostgreSQL database dump\n-- Base: escuela';
    return f;
  }

  ejecutar(linea) {
    const texto = linea.trim();
    if (!texto) return { salida: '' };
    this.historial.push(texto);
    if (texto === 'clear') return { salida: '', limpiar: true };
    if (/&&|;|`|\$\(/.test(texto)) return { salida: 'Esta demo ejecuta una orden a la vez. Para unir órdenes usa |' };
    let entrada = null;
    for (const parte of texto.split('|')) {
      const r = this.orden(parte.trim(), entrada);
      if (r.error) return { salida: r.error, error: true };
      entrada = r.salida;
    }
    return { salida: entrada };
  }

  orden(texto, entrada) {
    const bien = (salida = '') => ({ salida }); const mal = (error) => ({ error });
    let a = texto.split(/\s+/).filter(Boolean).map((x) => x.replace(/^["']|["']$/g, ''));
    const raiz = a[0] === 'sudo'; if (raiz) a = a.slice(1);
    const [cmd, ...r] = a; const datos = r.filter((x) => !x.startsWith('-'));
    const ruta = (p) => (p.startsWith('/') ? p : `/home/luis/${p.replace(/^(~|\.)\/?/, '')}`).replace(/(?<=.)\/$/, '');
    const f = this.archivos();
    const leer = (p) => {
      const q = ruta(p);
      if (!(q in f)) return mal(`${cmd}: ${p}: No such file or directory`);
      if (q === '/var/log/auth.log') { if (!raiz) return mal(`${cmd}: ${p}: Permission denied\nEse registro es privado. Prueba con sudo.`); this.vistas.add('auth'); }
      return bien(f[q]);
    };
    switch (cmd) {
      case undefined: return mal(raiz ? 'usage: sudo orden' : 'Falta una orden después de |');
      case 'ayuda': case 'help': return bien(AYUDA);
      case 'whoami': return bien(raiz ? 'root' : 'luis');
      case 'hostname': return bien('servidor-demo');
      case 'pwd': return bien('/home/luis');
      case 'uname': return bien(r.includes('-a') ? 'Linux servidor-demo 6.1.0-demo #1 SMP Debian x86_64 GNU/Linux' : 'Linux');
      case 'uptime': return bien(' 09:00:00 up 41 days,  3:12,  1 user,  load average: 0.18, 0.22, 0.20');
      case 'free': return bien('               total        used        free\nMem:           7.8Gi       3.1Gi       4.7Gi\nSwap:          2.0Gi          0B       2.0Gi');
      case 'echo': return bien(r.join(' '));
      case 'history': return bien(this.historial.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n'));
      case 'df': this.vistas.add('df'); return bien(`Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        60G   ${this.usado}G   ${this.lleno ? '  0' : `${60 - this.usado}G`}  ${Math.round((this.usado / 60) * 100)}% /`);
      case 'du': {
        const p = datos[0] ?? '';
        if (/^\/var\/log\/odoo(\/\*?)?$/.test(p)) { this.vistas.add('du'); return bien(p.endsWith('*') ? `12M\t/var/log/odoo/odoo.log${this.viejo ? `\n33G\t${VIEJO}` : ''}` : `${this.viejo ? '34G' : '12M'}\t${p}`); }
        if (/^\/var\/log(\/\*?)?$/.test(p)) return bien(p.endsWith('*') ? `1.2M\t/var/log/auth.log\n${this.viejo ? '34G' : '12M'}\t/var/log/odoo` : `${this.viejo ? '34G' : '14M'}\t${p}`);
        return mal('En esta demo, du revisa /var/log/* y /var/log/odoo/*');
      }
      case 'ls': {
        const p = ruta(datos[0] ?? '.'); const base = p === '/' ? '/' : `${p}/`;
        if (p in f) return bien(datos[0]);
        const n = [...new Set([...Object.keys(f), '/respaldos/'].filter((k) => k.startsWith(base)).map((k) => k.slice(base.length).split('/')[0]))].filter(Boolean);
        return n.length || p === '/respaldos' ? bien(n.sort().join('\n')) : mal(`ls: cannot access '${datos[0]}': No such file or directory`);
      }
      case 'cat': return datos[0] ? leer(datos[0]) : entrada !== null ? bien(entrada) : mal('Indica un archivo, por ejemplo: cat LEEME.txt');
      case 'head': case 'tail': {
        const m = texto.match(/\s-n?\s*(\d+)/); const n = m ? Number(m[1]) : 10;
        const archivo = datos.filter((x) => !/^\d+$/.test(x))[0];
        const o = archivo ? leer(archivo) : entrada !== null ? bien(entrada) : mal(`Indica un archivo para ${cmd}`);
        if (o.error) return o;
        const l = o.salida.split('\n'); return bien((cmd === 'head' ? l.slice(0, n) : l.slice(Math.max(0, l.length - n))).join('\n'));
      }
      case 'grep': {
        if (!datos[0]) return mal('Indica qué buscar, por ejemplo: grep Failed');
        const o = datos[1] ? leer(datos[1]) : entrada !== null ? bien(entrada) : mal('Indica dónde buscar');
        if (o.error) return o;
        const i = r.some((x) => /^-\w*i/.test(x)); const q = i ? datos[0].toLowerCase() : datos[0];
        return bien(o.salida.split('\n').filter((l) => (i ? l.toLowerCase() : l).includes(q)).join('\n'));
      }
      case 'journalctl': this.vistas.add('estado'); return bien(f['/var/log/odoo/odoo.log']);
      case 'systemctl': return this.servicio(datos, raiz);
      case 'service': return this.servicio([datos[1], datos[0]], raiz);
      case 'curl': return this.odoo ? bien('HTTP/1.1 200 OK\nServer: nginx') : bien('HTTP/1.1 502 Bad Gateway\nServer: nginx');
      case 'rm': {
        if (datos.some((p) => /^\/\*?$/.test(p))) return mal('No. Y en un servidor real, tampoco.');
        if (!datos[0]) return mal('rm: missing operand');
        const p = ruta(datos[0]);
        if (!(p in f)) return mal(`rm: cannot remove '${datos[0]}': No such file or directory`);
        if (p !== VIEJO) return mal('Ese archivo se necesita. En esta demo solo se borra el registro viejo.');
        if (!raiz) return mal(`rm: cannot remove '${datos[0]}': Permission denied`);
        this.viejo = false; return bien();
      }
      case 'ufw': {
        if (!raiz) return mal('ERROR: You need to be root to run this script');
        if (datos[0] === 'status') return bien(`Status: active\n\n${this.reglas.map((x, i) => `[${i + 1}] ${x}`).join('\n')}`);
        const m = datos.join(' ').match(/^(insert 1 )?deny from (\d{1,3}(?:\.\d{1,3}){3})$/);
        if (!m || m[2].split('.').some((n) => n > 255)) return mal('ERROR: Invalid syntax\nPrueba: sudo ufw insert 1 deny from IP');
        const regla = `Anywhere DENY ${m[2]}`;
        this.reglas = this.reglas.filter((x) => x !== regla);
        if (m[1]) { this.reglas.unshift(regla); return bien('Rule inserted'); }
        this.reglas.push(regla); return bien('Rule added\nOjo: quedó al final, y la regla que permite el puerto 22 se cumple antes. Usa insert 1.');
      }
      case 'pg_dump': {
        if (datos[0] !== 'escuela') return mal(`pg_dump: error: database "${datos[0] ?? 'luis'}" does not exist`);
        if (!/>\s*\/respaldos\/escuela\.sql$/.test(texto)) return mal('Guarda la copia en un archivo: pg_dump escuela > /respaldos/escuela.sql');
        if (this.lleno) return mal('pg_dump: error: could not write to output file: No space left on device');
        this.respaldo = true; this.copia = false; return bien();
      }
      case 'rsync': {
        if (datos[0] !== '/respaldos/' || datos[1] !== 'nas:/respaldos/') return mal('En esta demo: rsync -a /respaldos/ nas:/respaldos/');
        if (!this.respaldo) return mal('La carpeta /respaldos está vacía. Primero crea el respaldo.');
        this.copia = true; return bien(r.some((x) => /^-\w*v/.test(x)) ? 'sending incremental file list\nescuela.sql' : '');
      }
      default: return mal(`bash: ${cmd}: command not found\nEscribe "ayuda" para ver las órdenes de esta demo.`);
    }
  }

  servicio([accion, nombre = ''], raiz) {
    const s = nombre.replace(/\.service$/, '');
    if (!Object.hasOwn(SERVICIOS, s)) return { error: `Unit ${s || '(sin nombre)'}.service could not be found.` };
    const activo = s !== 'odoo' || this.odoo;
    if (accion === 'status') {
      if (s === 'odoo') this.vistas.add('estado');
      return { salida: `● ${s}.service - ${SERVICIOS[s]}\n     Active: ${activo ? 'active (running)' : "failed (Result: exit-code)\n     odoo[731]: [Errno 28] No space left on device"}` };
    }
    if (accion === 'is-active') return { salida: activo ? 'active' : 'failed' };
    if (!['start', 'restart'].includes(accion)) return { error: 'En esta demo: systemctl status, start o restart' };
    if (!raiz) return { error: `Failed to ${accion} ${s}.service: Access denied\nPara cambiar un servicio se necesita sudo.` };
    if (s === 'odoo') { if (this.lleno) return { error: 'Job for odoo.service failed because the control process exited with error code.\nSee "systemctl status odoo.service" for details.' }; this.odoo = true; }
    return { salida: '' };
  }

  /** Lo único que puede hacer el personal desde la ventana gráfica. */
  reiniciarDesdePanel() {
    const r = this.servicio(['restart', 'odoo'], true);
    return r.error ? 'No pudo iniciar porque el disco está lleno. Sistemas tiene que revisarlo.' : 'El sistema de la escuela está funcionando.';
  }
}

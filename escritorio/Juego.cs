// Programa de Windows que abre el juego con doble clic.
// Lleva el juego adentro, lo sirve solo para este PC y lo muestra en una ventana de Edge (ya viene con Windows).
// Se compila con: npm run exe
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Taller El Pistón")]
[assembly: AssemblyProduct("Taller El Pistón")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Juego
{
    // El puerto es fijo porque el progreso se guarda por dirección. Si cambia, se empieza de cero.
    const int Puerto = 47615;
    static readonly Assembly Yo = Assembly.GetExecutingAssembly();

    [STAThread]
    static void Main(string[] args)
    {
        bool primero;
        using (new Mutex(true, "TallerElPiston4JB1T", out primero))
        {
            TcpListener servidor = null;
            if (primero)
            {
                servidor = new TcpListener(IPAddress.Loopback, Puerto); // solo este PC puede entrar
                try { servidor.Start(); }
                catch (SocketException)
                {
                    MessageBox.Show("Otro programa está usando el puerto " + Puerto + ". Reinicia el PC y vuelve a abrir el juego.", "Taller El Pistón");
                    return;
                }
                var hilo = new Thread(() => Atender(servidor)) { IsBackground = true };
                hilo.Start();
            }
            Abrir(args.Length > 0 ? args[0] : "", primero);
        }
    }

    static void Abrir(string extra, bool primero)
    {
        string url = "http://127.0.0.1:" + Puerto + "/";
        string navegador = Buscar("msedge.exe") ?? Buscar("chrome.exe");
        if (navegador == null)
        {
            Process.Start(url);
            if (primero) MessageBox.Show("El juego se abrió en tu navegador. Deja esta ventana abierta mientras juegas.", "Taller El Pistón");
            return;
        }
        string perfil = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TallerElPiston");
        string opciones = "--app=" + url + "?app --user-data-dir=\"" + perfil + "\" --no-first-run --no-default-browser-check --disable-sync"
            + " --disable-background-mode --autoplay-policy=no-user-gesture-required --start-maximized " + extra;
        var p = Process.Start(new ProcessStartInfo(navegador, opciones) { UseShellExecute = false });
        if (!primero) return;
        // Edge a veces se relanza con otro proceso, así que esperar al primero no basta.
        // Mientras la ventana esté abierta existe el archivo "lockfile" en su perfil.
        p.WaitForExit();
        string candado = Path.Combine(perfil, "lockfile");
        for (int i = 0; i < 100 && !File.Exists(candado); i++) Thread.Sleep(100);
        while (File.Exists(candado)) Thread.Sleep(500);
    }

    static string Buscar(string exe)
    {
        foreach (var raiz in new[] { Registry.CurrentUser, Registry.LocalMachine })
            using (var k = raiz.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe))
            {
                var ruta = k == null ? null : k.GetValue("") as string;
                if (ruta != null && File.Exists(ruta.Trim('"'))) return ruta.Trim('"');
            }
        return null;
    }

    static void Atender(TcpListener servidor)
    {
        while (true)
        {
            var cliente = servidor.AcceptTcpClient();
            ThreadPool.QueueUserWorkItem(_ => { try { using (cliente) Responder(cliente); } catch (IOException) { } catch (SocketException) { } });
        }
    }

    // Servidor mínimo: entrega los archivos que van dentro del .exe. La música se pide por pedazos (Range).
    static void Responder(TcpClient cliente)
    {
        cliente.ReceiveTimeout = 10000;
        var red = cliente.GetStream();
        var lector = new StreamReader(red, Encoding.ASCII);
        var linea = lector.ReadLine();
        if (linea == null) return;
        long desde = 0, hasta = -1; string h;
        while (!string.IsNullOrEmpty(h = lector.ReadLine()))
        {
            if (!h.StartsWith("Range: bytes=", StringComparison.OrdinalIgnoreCase)) continue;
            var r = h.Substring(13).Split('-');
            long.TryParse(r[0], out desde);
            if (r.Length < 2 || !long.TryParse(r[1], out hasta)) hasta = -1;
        }
        var partes = linea.Split(' ');
        var ruta = partes.Length > 1 ? Uri.UnescapeDataString(partes[1].Split('?')[0]).TrimStart('/') : "";
        if (ruta == "") ruta = "index.html";
        using (var datos = Yo.GetManifestResourceStream(ruta))
        {
            if (datos == null || partes[0] != "GET") { Encabezado(red, "404 Not Found", "text/plain", 0, ""); return; }
            bool parte = desde > 0 || hasta >= 0;
            if (hasta < 0 || hasta >= datos.Length) hasta = datos.Length - 1;
            if (desde > hasta) { Encabezado(red, "416 Range Not Satisfiable", "text/plain", 0, "Content-Range: bytes */" + datos.Length + "\r\n"); return; }
            long faltan = hasta - desde + 1;
            Encabezado(red, parte ? "206 Partial Content" : "200 OK", Tipo(ruta), faltan, parte ? "Content-Range: bytes " + desde + "-" + hasta + "/" + datos.Length + "\r\n" : "");
            datos.Position = desde;
            var bloque = new byte[65536];
            while (faltan > 0)
            {
                int n = datos.Read(bloque, 0, (int)Math.Min(bloque.Length, faltan));
                if (n <= 0) break;
                red.Write(bloque, 0, n); faltan -= n;
            }
        }
    }

    static void Encabezado(Stream red, string estado, string tipo, long largo, string extra)
    {
        var b = Encoding.ASCII.GetBytes("HTTP/1.1 " + estado + "\r\nContent-Type: " + tipo + "\r\nContent-Length: " + largo
            + "\r\nAccept-Ranges: bytes\r\nCache-Control: no-cache\r\nConnection: close\r\n" + extra + "\r\n");
        red.Write(b, 0, b.Length);
    }

    static readonly Dictionary<string, string> Tipos = new Dictionary<string, string> {
        { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" },
        { ".mp3", "audio/mpeg" }, { ".woff2", "font/woff2" }, { ".woff", "font/woff" }, { ".svg", "image/svg+xml" }, { ".png", "image/png" }, { ".jpg", "image/jpeg" } };

    static string Tipo(string ruta)
    {
        string t;
        return Tipos.TryGetValue(Path.GetExtension(ruta).ToLowerInvariant(), out t) ? t : "application/octet-stream";
    }
}

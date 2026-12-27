// HTTP só em loopback. O servidor só entrega os arquivos que o preparador gerou.
// O mesmo processo conversa com o CDP para dispensar um controlador separado.
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

public sealed class GudeLocal : IDisposable {
    readonly TcpListener servidor = new TcpListener(IPAddress.Loopback, 0);
    readonly Dictionary<string, byte[]> arquivos = new();
    readonly ClientWebSocket ws = new ClientWebSocket();
    readonly TaskCompletionSource<string> fim = new(TaskCreationOptions.RunContinuationsAsynchronously);
    public Task<string> Resultado => fim.Task;
    public volatile bool Iniciou;
    public volatile string Ultimo = "";
    public volatile string Etapa = "";
    public string Origem { get; }
    public GudeLocal(string dir) {
        foreach (var f in Directory.GetFiles(dir,"*",SearchOption.AllDirectories))
            arquivos["/"+Path.GetRelativePath(dir,f).Replace('\\','/')] = File.ReadAllBytes(f);
        servidor.Start();
        Origem = "http://127.0.0.1:"+((IPEndPoint)servidor.LocalEndpoint).Port;
        _ = Escutar();
    }
    async Task Escutar() {
        try { while (true) _ = Responder(await servidor.AcceptTcpClientAsync()); }
        catch (Exception e) { fim.TrySetException(e); }
    }
    async Task Responder(TcpClient c) {
        using (c) try {
            using var s = c.GetStream();
            using var r = new StreamReader(s, Encoding.ASCII);
            var linha = await r.ReadLineAsync();
            if (linha == null) return;
            var pedido = linha.Split(' ')[1].Split('?',2);
            while (!string.IsNullOrEmpty(await r.ReadLineAsync())) {}
            var arq = pedido[0];
            Ultimo = arq;
            if (arq == "/versoes.json") Iniciou = true;
            if (arq.StartsWith("/etapa-")) Etapa = arq;
            var tipo = Path.GetExtension(arq) switch {
                ".js" => "text/javascript", ".html" => "text/html", ".css" => "text/css",
                ".json" => "application/json", ".woff2" => "font/woff2", ".svg" => "image/svg+xml",
                ".png" => "image/png", _ => "application/octet-stream"
            };
            var ok = arquivos.TryGetValue(arq,out var corpo) || arq.StartsWith("/etapa-");
            if (arq == "/fim" && pedido.Length == 2) {
                fim.TrySetResult(Uri.UnescapeDataString(pedido[1]));
                ok = true;
            }
            corpo ??= Array.Empty<byte>();
            var cab = "HTTP/1.1 "+(ok ? "200 OK" : "404 Not Found")+"\r\nContent-Type: "+tipo+"\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Length: "+corpo.Length+"\r\n\r\n";
            await s.WriteAsync(Encoding.ASCII.GetBytes(cab));
            await s.WriteAsync(corpo);
        } catch (IOException) {} // O Chrome pode cancelar a leitura ao fechar o iframe.
    }
    public Task Conectar(string url) => ws.ConnectAsync(new Uri(url),CancellationToken.None);
    int id;
    public async Task<string> Cdp(string metodo, string parametros) {
        int seq = ++id;
        var corpo = "{\"id\":"+seq+",\"method\":\""+metodo+"\",\"params\":"+parametros+"}";
        await ws.SendAsync(new ArraySegment<byte>(Encoding.UTF8.GetBytes(corpo)),WebSocketMessageType.Text,true,CancellationToken.None);
        var buf = new ArraySegment<byte>(new byte[65536]);
        while (true) {
            using var msg = new MemoryStream();
            WebSocketReceiveResult p;
            do {
                p = await ws.ReceiveAsync(buf,CancellationToken.None);
                if (p.MessageType == WebSocketMessageType.Close) throw new IOException("CDP desconectado");
                msg.Write(buf.Array,0,p.Count);
            } while (!p.EndOfMessage);
            using var json = JsonDocument.Parse(msg.ToArray());
            var obj = json.RootElement;
            if (!obj.TryGetProperty("id",out var n) || n.GetInt32() != seq) continue;
            if (obj.TryGetProperty("error",out var erro)) throw new IOException(erro.ToString());
            return obj.GetProperty("result").GetRawText();
        }
    }
    public void Dispose() { ws.Dispose(); servidor.Stop(); }
}

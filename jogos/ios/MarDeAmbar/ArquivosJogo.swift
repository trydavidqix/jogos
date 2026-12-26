import Foundation
import UniformTypeIdentifiers
import WebKit

/// Serve o jogo web empacotado em `Web/` pelo esquema `ambar://`.
/// Os caminhos absolutos do Vite (`/assets`, `/mapa`, `/heroi`) precisam de uma origem HTTP-like.
final class ArquivosJogo: NSObject, WKURLSchemeHandler {
    static let esquema = "ambar"
    static let origem = "ambar://jogo"

    private let raiz: URL

    init(raiz: URL) {
        self.raiz = raiz.standardizedFileURL
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else {
            task.didFailWithError(URLError(.badURL))
            return
        }

        let relativo = caminhoRelativo(url)
        let arquivo = raiz.appendingPathComponent(relativo).standardizedFileURL
        guard arquivo.path.hasPrefix(raiz.path) else {
            responder(task, url: url, status: 403, mime: "text/plain", dados: Data("caminho recusado".utf8))
            return
        }

        var destino = arquivo
        var isDir: ObjCBool = false
        if FileManager.default.fileExists(atPath: destino.path, isDirectory: &isDir), isDir.boolValue {
            destino = destino.appendingPathComponent("inicio.html")
        }

        guard let dados = try? Data(contentsOf: destino) else {
            responder(task, url: url, status: 404, mime: "text/plain", dados: Data("não encontrado".utf8))
            return
        }

        let mime = mimeType(destino.pathExtension)
        // Range só no áudio: um recorte em textura ou modelo quebra o decode.
        if mime.hasPrefix("audio/"), let faixa = faixaPedida(task.request, tamanho: dados.count) {
            let fatia = dados.subdata(in: faixa)
            responder(
                task,
                url: url,
                status: 206,
                mime: mime,
                dados: fatia,
                extra: [
                    "Content-Range": "bytes \(faixa.lowerBound)-\(faixa.upperBound - 1)/\(dados.count)",
                    "Accept-Ranges": "bytes",
                ]
            )
            return
        }

        responder(task, url: url, status: 200, mime: mime, dados: dados, extra: ["Accept-Ranges": "bytes"])
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private func caminhoRelativo(_ url: URL) -> String {
        var path = url.path
        if path.isEmpty || path == "/" { return "inicio.html" }
        if path.hasPrefix("/") { path.removeFirst() }
        return path.removingPercentEncoding ?? path
    }

    private func mimeType(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "glb": return "model/gltf-binary"
        case "mp3": return "audio/mpeg"
        case "wasm": return "application/wasm"
        case "woff2": return "font/woff2"
        default:
            return UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    private func faixaPedida(_ request: URLRequest, tamanho: Int) -> Range<Int>? {
        guard tamanho > 0,
              let cabeca = request.value(forHTTPHeaderField: "Range"),
              cabeca.hasPrefix("bytes=")
        else { return nil }
        let partes = cabeca.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
        guard partes.count == 2 else { return nil }
        let inicio = Int(partes[0]) ?? 0
        let fim = partes[1].isEmpty ? tamanho - 1 : (Int(partes[1]) ?? (tamanho - 1))
        let baixo = max(0, min(inicio, tamanho - 1))
        let alto = max(baixo, min(fim, tamanho - 1))
        return baixo..<(alto + 1)
    }

    private func responder(
        _ task: WKURLSchemeTask,
        url: URL,
        status: Int,
        mime: String,
        dados: Data,
        extra: [String: String] = [:]
    ) {
        var cabecas = extra
        cabecas["Content-Type"] = mime
        cabecas["Content-Length"] = String(dados.count)
        cabecas["Access-Control-Allow-Origin"] = "*"
        cabecas["Cache-Control"] = "no-cache"
        guard let resposta = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: cabecas) else {
            task.didFailWithError(URLError(.cannotParseResponse))
            return
        }
        task.didReceive(resposta)
        task.didReceive(dados)
        task.didFinish()
    }
}

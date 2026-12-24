import AVFoundation
import UIKit
import WebKit

final class JogoViewController: UIViewController, WKNavigationDelegate {
    private var web: WKWebView!
    private let aviso = UILabel()
    private let medida = MedidaQuadros()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.10, green: 0.22, blue: 0.28, alpha: 1)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)

        aviso.translatesAutoresizingMaskIntoConstraints = false
        aviso.textColor = .white
        aviso.font = .systemFont(ofSize: 16, weight: .medium)
        aviso.textAlignment = .center
        aviso.numberOfLines = 0
        aviso.text = "O Segredo das Oito Ilhas"
        view.addSubview(aviso)
        NSLayoutConstraint.activate([
            aviso.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            aviso.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            aviso.leadingAnchor.constraint(greaterThanOrEqualTo: view.leadingAnchor, constant: 24),
            aviso.trailingAnchor.constraint(lessThanOrEqualTo: view.trailingAnchor, constant: -24),
        ])

        guard let raiz = Bundle.main.url(forResource: "Web", withExtension: nil) else {
            mostrarErro("A pasta Web do jogo não está no app. Rode jogos/ios/preparar.sh e compile de novo.")
            return
        }

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(ArquivosJogo(raiz: raiz), forURLScheme: ArquivosJogo.esquema)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.userContentController.add(medida, name: "iosMedida")

        web = WKWebView(frame: view.bounds, configuration: config)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = true
        web.scrollView.showsVerticalScrollIndicator = false
        web.scrollView.showsHorizontalScrollIndicator = false
        web.isMultipleTouchEnabled = true
        web.scrollView.isMultipleTouchEnabled = true
        view.addSubview(web)
        view.bringSubviewToFront(aviso)

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(gravarPartida),
            name: UIApplication.willResignActiveNotification,
            object: nil
        )

        if let url = URL(string: "\(ArquivosJogo.origem)/inicio.html") {
            web.load(URLRequest(url: url))
        }
    }

    /// O jogo grava a posição no evento pagehide. Fechar o app no iOS nem sempre dispara esse evento.
    @objc private func gravarPartida() {
        web?.evaluateJavaScript("window.dispatchEvent(new Event('pagehide'))", completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        aviso.isHidden = true
        let inicio = webView.url?.path.hasSuffix("inicio.html") == true
        web.scrollView.isScrollEnabled = inicio
        web.scrollView.bounces = inicio
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        mostrarErro(error.localizedDescription)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        mostrarErro(error.localizedDescription)
    }

    private func mostrarErro(_ texto: String) {
        aviso.isHidden = false
        aviso.text = texto
    }
}

/// Recebe as amostras de quadros enviadas por `toque.js` e deixa-as no registo do simulador.
private final class MedidaQuadros: NSObject, WKScriptMessageHandler {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "iosMedida" else { return }
        NSLog("ios-medida %@", String(describing: message.body))
    }
}

import SwiftUI
import Capacitor
import WebKit
import UIKit

/// 让 iOS 和安卓一样支持侧滑返回：WKWebView 默认关掉了这个手势。
public class PuppyBridgeViewController: CAPBridgeViewController {
    public override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        let webView = super.webView(with: frame, configuration: configuration)
        webView.allowsBackForwardNavigationGestures = true
        // 启动和状态栏区域都用页面底色，避免露出黑色原生背景
        webView.isOpaque = true
        webView.backgroundColor = UIColor(red: 253 / 255, green: 243 / 255, blue: 231 / 255, alpha: 1)
        return webView
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PuppyBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

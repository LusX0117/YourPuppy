import SwiftUI
import Capacitor
import WebKit
import UIKit

/// 去掉键盘上方的上一个/下一个/完成辅助条，让网页输入框和原生 App 一致。
public class PuppyWebView: WKWebView {
    public override var inputAssistantItem: UITextInputAssistantItem {
        let item = super.inputAssistantItem
        item.leadingBarButtonGroups = []
        item.trailingBarButtonGroups = []
        return item
    }
}

/// 让 iOS 和安卓一样支持侧滑返回：WKWebView 默认关掉了这个手势。
public class PuppyBridgeViewController: CAPBridgeViewController {
    public override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        let webView = PuppyWebView(frame: frame, configuration: configuration)
        webView.allowsBackForwardNavigationGestures = true
        webView.inputAssistantItem.leadingBarButtonGroups = []
        webView.inputAssistantItem.trailingBarButtonGroups = []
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

import SwiftUI
import Capacitor
import WebKit
import UIKit
import ObjectiveC

/// 去掉键盘上方的上一个/下一个/完成辅助条，让网页输入框和原生 App 一致。
public class PuppyWebView: WKWebView {
    public override var inputAssistantItem: UITextInputAssistantItem {
        let item = super.inputAssistantItem
        item.leadingBarButtonGroups = []
        item.trailingBarButtonGroups = []
        return item
    }
}

private final class PuppyNoInputAccessoryHelper: NSObject {
    @objc var inputAccessoryView: AnyObject? { nil }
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

    public override func capacitorDidLoad() {
        super.capacitorDidLoad()
        hideKeyboardToolbar()
    }

    public override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        hideKeyboardToolbar()
    }

    /// 键盘辅助条实际挂在 WKWebView 内部的 WKContentView 上，只改 WKWebView 自己不够。
    private func hideKeyboardToolbar() {
        guard let webView else { return }
        webView.inputAssistantItem.leadingBarButtonGroups = []
        webView.inputAssistantItem.trailingBarButtonGroups = []

        guard let target = webView.scrollView.subviews.first(where: {
            String(describing: type(of: $0)).hasPrefix("WKContent")
        }) else { return }

        target.inputAssistantItem.leadingBarButtonGroups = []
        target.inputAssistantItem.trailingBarButtonGroups = []

        // 某些 iOS 版本仍会画出辅助条，兜底把内部视图的 inputAccessoryView 直接置空。
        guard let superclass = target.superclass else { return }
        let className = "\(superclass)_PuppyNoAccessory"
        var replacement: AnyClass? = NSClassFromString(className)
        if replacement == nil,
           let original = object_getClass(target),
           let cName = className.cString(using: .ascii) {
          replacement = objc_allocateClassPair(original, cName, 0)
          if let replacement { objc_registerClassPair(replacement) }
        }
        guard let replacement,
              let method = class_getInstanceMethod(
                PuppyNoInputAccessoryHelper.self,
                #selector(getter: PuppyNoInputAccessoryHelper.inputAccessoryView)
              ) else { return }
        class_addMethod(
          replacement,
          #selector(getter: PuppyNoInputAccessoryHelper.inputAccessoryView),
          method_getImplementation(method),
          method_getTypeEncoding(method)
        )
        object_setClass(target, replacement)
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PuppyBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

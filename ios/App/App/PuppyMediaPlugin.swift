import Capacitor
import Foundation
import Photos

/// 把聊天里的图片保存到系统相册。JS 侧通过 registerPlugin('PuppyMedia') 调用。
/// Capacitor 9 用 CAPPlugin + CAPBridgedPlugin，并在 capacitor.config.json 的 packageClassList 里登记类名。
@objc(PuppyMediaPlugin)
public class PuppyMediaPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PuppyMediaPlugin"
    public let jsName = "PuppyMedia"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveImage", returnType: CAPPluginReturnPromise),
    ]

    @objc public func saveImage(_ call: CAPPluginCall) {
        guard let dataUrl = call.getString("dataUrl"),
              dataUrl.hasPrefix("data:image/"),
              let comma = dataUrl.firstIndex(of: ",") else {
            call.reject("图片数据不正确")
            return
        }

        let header = String(dataUrl[dataUrl.index(dataUrl.startIndex, offsetBy: 5)..<comma])
        let mime = header.split(separator: ";").first.map(String.init) ?? "image/jpeg"
        let encoded = String(dataUrl[dataUrl.index(after: comma)...])
        guard let data = Data(base64Encoded: encoded), !data.isEmpty else {
            call.reject("图片数据不正确")
            return
        }

        let requestedName = call.getString("fileName") ?? "puppy.jpg"
        let fileName = sanitized(requestedName, mime: mime)

        // 只请求「添加」权限，不读取整个相册。
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { [weak self] status in
            guard let self else {
                call.reject("保存失败，请稍后重试")
                return
            }
            guard status == .authorized || status == .limited else {
                call.reject("没有相册权限，请在系统设置里允许访问相册")
                return
            }
            self.save(data: data, fileName: fileName, call: call)
        }
    }

    private func sanitized(_ name: String, mime: String) -> String {
        let allowed = Set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-")
        var base = name.filter { allowed.contains($0) }
        if base.isEmpty { base = "puppy" }

        let lower = base.lowercased()
        let hasValidExtension = ["jpg", "jpeg", "png", "webp"].contains { lower.hasSuffix(".\($0)") }
        if !hasValidExtension {
            let ext = mime == "image/png" ? "png" : mime == "image/webp" ? "webp" : "jpg"
            base += ".\(ext)"
        }
        return base
    }

    private func save(data: Data, fileName: String, call: CAPPluginCall) {
        PHPhotoLibrary.shared().performChanges({
            let request = PHAssetCreationRequest.forAsset()
            let options = PHAssetResourceCreationOptions()
            options.originalFilename = fileName
            request.addResource(with: .photo, data: data, options: options)
        }, completionHandler: { success, error in
            DispatchQueue.main.async {
                if success {
                    call.resolve(["uri": "ph://puppy/saved"])
                } else {
                    call.reject("保存图片失败：\(error?.localizedDescription ?? "未知错误")")
                }
            }
        })
    }
}

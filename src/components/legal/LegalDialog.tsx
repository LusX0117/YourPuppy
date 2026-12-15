import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LEGAL_CONTACT, LEGAL_DOCUMENTS, LEGAL_OPERATOR, type LegalDocumentKey } from '@/lib/legal';

interface LegalDialogProps {
  documentKey: LegalDocumentKey;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function LegalDialog({ documentKey, open, onOpenChange }: LegalDialogProps) {
  const document = LEGAL_DOCUMENTS[documentKey];
  const placeholder = LEGAL_OPERATOR === '待补充' || LEGAL_CONTACT === '待补充';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl p-0">
        <DialogHeader className="border-b border-border/70 px-5 pb-3 pt-5 text-left">
          <DialogTitle className="text-lg">{document.title}</DialogTitle>
          <DialogDescription>更新日期：{document.updatedAt}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[calc(86dvh-6rem)] space-y-4 overflow-y-auto px-5 py-4 text-[13px] leading-relaxed text-foreground/85">
          {placeholder ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
              运营者名称和联系邮箱尚未填写，当前为开发测试版本；正式公开前会补充完整信息。
            </p>
          ) : null}
          <p>{document.intro}</p>
          {document.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-[13px] font-semibold text-foreground">{section.heading}</h3>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

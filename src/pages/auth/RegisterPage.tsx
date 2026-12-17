import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import AuthShell from '@/components/common/AuthShell';
import BirthDatePicker from '@/components/common/BirthDatePicker';
import LegalDialog from '@/components/legal/LegalDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/auth-context';
import { AGREEMENT_VERSION, type LegalDocumentKey } from '@/lib/legal';
import { homePathFor, type Role } from '@/lib/nav';
import { validateRegister, type RegisterErrors } from '@/lib/rules';
import type { Gender } from '@/lib/types';

const GENDER_LABELS: Record<Gender, string> = {
  male: '男',
  female: '女',
  other: '其他',
};

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [acceptedAgreements, setAcceptedAgreements] = useState(false);
  const [agreementError, setAgreementError] = useState('');
  const [legalDoc, setLegalDoc] = useState<LegalDocumentKey | null>(null);

  if (user) {
    return <Navigate to={user.deletionPending ? '/restore-account' : homePathFor(user.role)} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setFormError('');

    const payload = {
      username,
      gender,
      birthDate,
      password,
      confirmPassword,
      nickname,
      role,
    };
    const clientErrors = validateRegister(payload);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;
    if (!acceptedAgreements) {
      setAgreementError('请先阅读并同意用户协议和隐私政策');
      return;
    }
    setAgreementError('');

    setSubmitting(true);
    try {
      const result = await register({
        ...payload,
        gender: gender as Gender,
        role: role as Role,
        acceptedAgreements: true,
        agreementVersion: AGREEMENT_VERSION,
      });

      if (result.ok === false) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setFormError(result.message ?? '注册失败');
        return;
      }
      toast.success('注册成功，欢迎加入');
      navigate(homePathFor(result.role ?? 'owner'), { replace: true });
    } catch {
      // register 内部通常已转成失败结果；这里兜住意外异常，避免按钮永远停在“创建中”。
      setFormError('注册没有完成，请检查网络后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="注册"
      description="先选择你的身份，再认识彼此"
      footer={
        <span>
          已经有账户？
          <Link to="/login" className="ml-1 font-medium text-primary hover:underline">
            去登录
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">我的身份</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 'owner', title: '主人', hint: '管理团体、发放 puppy 币' },
                { value: 'puppy', title: '小狗', hint: '赚币、兑换、发状态' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                aria-pressed={role === option.value}
                className={
                  role === option.value
                    ? 'rounded-xl border-2 border-primary bg-secondary/60 px-3 py-3 text-left'
                    : 'rounded-xl border border-border bg-card px-3 py-3 text-left hover:border-primary/50'
                }
              >
                <span className="block text-sm font-semibold text-foreground">{option.title}</span>
                <span className="mt-1 block text-xs leading-snug text-muted-foreground">
                  {option.hint}
                </span>
              </button>
            ))}
          </div>
          {errors.role ? <p className="text-xs text-destructive">{errors.role}</p> : null}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="username">账户名</Label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="3–20 位字母、数字或下划线"
            autoComplete="username"
          />
          {errors.username ? <p className="text-xs text-destructive">{errors.username}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="gender">性别</Label>
          <select
            id="gender"
            value={gender}
            onChange={(event) => setGender(event.target.value as Gender)}
            className="h-11 w-full rounded-xl border border-white/70 bg-white/60 px-3 text-sm font-medium text-foreground shadow-[inset_0_1px_0_white] outline-none backdrop-blur-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <option value="">请选择</option>
            {(Object.keys(GENDER_LABELS) as Gender[]).map((value) => (
              <option key={value} value={value}>
                {GENDER_LABELS[value]}
              </option>
            ))}
          </select>
          {errors.gender ? <p className="text-xs text-destructive">{errors.gender}</p> : null}
        </div>

        <div className="space-y-2">
          <Label>出生日期</Label>
          <BirthDatePicker value={birthDate} onChange={setBirthDate} />
          {errors.birthDate ? (
            <p className="text-xs text-destructive">{errors.birthDate}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="nickname">昵称</Label>
          <Input
            id="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder="团体里显示的名字，最多 12 个字"
            maxLength={12}
          />
          {errors.nickname ? <p className="text-xs text-destructive">{errors.nickname}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">密码</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="至少 6 位"
            autoComplete="new-password"
          />
          {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">确认密码</Label>
          <Input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
          />
          {errors.confirmPassword ? (
            <p className="text-xs text-destructive">{errors.confirmPassword}</p>
          ) : null}
        </div>

        <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/30 px-3 py-2.5">
          <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={acceptedAgreements}
              onChange={(event) => {
                setAcceptedAgreements(event.target.checked);
                if (event.target.checked) setAgreementError('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(24_90%_53%)]"
            />
            <span>
              我已阅读并同意
              <button
                type="button"
                className="mx-0.5 font-medium text-primary underline underline-offset-2"
                onClick={() => setLegalDoc('terms')}
              >
                《用户协议》
              </button>
              和
              <button
                type="button"
                className="mx-0.5 font-medium text-primary underline underline-offset-2"
                onClick={() => setLegalDoc('privacy')}
              >
                《隐私政策》
              </button>
            </span>
          </label>
          {agreementError ? <p className="text-xs text-destructive">{agreementError}</p> : null}
        </div>

        {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? '创建中…' : '创建账户'}
        </Button>
      </form>
      <LegalDialog
        documentKey={legalDoc ?? 'terms'}
        open={legalDoc !== null}
        onOpenChange={(open) => {
          if (!open) setLegalDoc(null);
        }}
      />
    </AuthShell>
  );
}

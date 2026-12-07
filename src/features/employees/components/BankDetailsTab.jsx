import { useEffect, useState } from 'react';
import { Eye, EyeOff, Landmark, Pencil, Plus } from 'lucide-react';
import { useEmployeeBank, useSaveBank } from '@/features/employees/hooks/useEmployeeProfile';
import { Button, Card, CardContent, CardHeader, EmptyState, SkeletonCard } from '@/shared/ui';

const EMPTY_BANK = {
  bankName: '',
  accountHolderName: '',
  accountNumber: '',
  ifscCode: '',
  branchName: '',
};

export function BankDetailsTab({ employeeId, canCreate, canEdit }) {
  const { data: bank, isLoading, isError, error } = useEmployeeBank(employeeId);
  const saveMutation = useSaveBank(employeeId);
  const [editing, setEditing] = useState(false);
  const [showAcct, setShowAcct] = useState(false);
  const [form, setForm] = useState(EMPTY_BANK);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setForm(
      bank
        ? {
            bankName: bank.bankName || '',
            accountHolderName: bank.accountHolderName || '',
            accountNumber: bank.accountNumber || '',
            ifscCode: bank.ifscCode || '',
            branchName: bank.branchName || '',
          }
        : EMPTY_BANK
    );
  }, [bank]);

  if (isLoading) return <SkeletonCard lines={4} />;
  if (isError) {
    return (
      <Card>
        <CardContent className="p-4 text-xs text-rose-700">
          {error?.message || 'Unable to load bank details.'}
        </CardContent>
      </Card>
    );
  }

  const isEdit = Boolean(bank?.id);
  const canModify = isEdit ? canEdit : canCreate;
  const maskedAccount =
    bank?.accountNumber && !showAcct
      ? `••••${String(bank.accountNumber).slice(-4)}`
      : bank?.accountNumber;

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const payload = {
      ...(isEdit ? { id: bank.id } : {}),
      employeeId,
      bankName: form.bankName.trim(),
      accountHolderName: form.accountHolderName.trim(),
      accountNumber: form.accountNumber.trim(),
      ifscCode: form.ifscCode.trim().toUpperCase(),
      branchName: form.branchName.trim(),
    };
    saveMutation.mutate(
      { isEdit, payload },
      {
        onSuccess: () => setEditing(false),
        onError: (err) => setErrorMsg(err?.message || 'Unable to save bank details.'),
      }
    );
  };

  return (
    <Card>
      <CardHeader
        title="Bank Details"
        action={
          canModify &&
          !editing &&
          bank && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          )
        }
      />
      <CardContent>
        {errorMsg && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { key: 'bankName', label: 'Bank Name', max: 150, required: true },
                { key: 'accountHolderName', label: 'Account Holder Name', max: 150, required: true },
                { key: 'accountNumber', label: 'Account Number', max: 30, required: true },
                { key: 'ifscCode', label: 'IFSC Code', max: 15, required: true },
                { key: 'branchName', label: 'Branch Name', max: 150, required: false },
              ].map((f) => (
                <label key={f.key} className="block space-y-1">
                  <span className="font-medium text-slate-700">{f.label}</span>
                  <input
                    value={form[f.key]}
                    maxLength={f.max}
                    required={f.required}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={saveMutation.isPending}>
                {isEdit ? 'Update Bank Details' : 'Save Bank Details'}
              </Button>
            </div>
          </form>
        ) : !bank ? (
          <EmptyState
            icon={Landmark}
            title="No bank details added"
            description="Add salary bank account details for payroll processing."
            action={
              canCreate && (
                <Button size="sm" onClick={() => setEditing(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Bank Details
                </Button>
              )
            }
          />
        ) : (
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium text-slate-500">Bank Name</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{bank.bankName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">Account Holder</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{bank.accountHolderName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">Account Number</dt>
              <dd className="mt-0.5 flex items-center gap-2 font-medium text-slate-900 tabular-nums">
                <span>{maskedAccount}</span>
                <button
                  type="button"
                  onClick={() => setShowAcct((v) => !v)}
                  className="text-aqua-600 hover:text-aqua-700"
                  aria-label={showAcct ? 'Hide account number' : 'Show account number'}
                >
                  {showAcct ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">IFSC Code</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">{bank.ifscCode}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-slate-500">Branch</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{bank.branchName || '—'}</dd>
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

// components/AddAssetInstanceModal.tsx
'use client';

import * as React from 'react';
import { useForm, Controller, SubmitHandler } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import useSWR from 'swr';

// MUI Components
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormHelperText from '@mui/material/FormHelperText';

// --- Types ---
type AssetTypeInfo = {
  id: number;
  name: string;
};

type AssetInstanceAddFormShape = {
  inventoryNumber: string;
  quantity: number;
  unit_cost: string; 
  purchase_date: string;
  notes: string | null;
  current_employee_id: number | null;
};

type AssetInstanceApiResponse = {
    id: number;
};

interface AddAssetInstanceModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitSuccess: (newInstance: AssetInstanceApiResponse) => void;
  assetType: AssetTypeInfo | null;
}

// --- Validation Schema ---
const validationSchema = yup.object({
  inventoryNumber: yup.string().trim().required("Інвентарний номер є обов'язковим"),
  quantity: yup.number().required("Кількість є обов'язковою").min(1, 'Кількість має бути 1 або більше').integer('Кількість має бути цілим числом').typeError('Введіть дійсну кількість'),
  unit_cost: yup.string().required("Вартість за одиницю є обов'язковою").test('is-valid-cost', 'Введіть дійсну вартість (число >= 0)', (value) => {
        if (value === undefined || value === null || value.trim() === '') return false;
        const processedValue = value.replace(',', '.');
        const num = Number(processedValue);
        return !isNaN(num) && isFinite(num) && num >= 0;
    }),
  purchase_date: yup.string().required("Дата придбання є обов'язковою").matches(/^\d{4}-\d{2}-\d{2}$/, 'Невірний формат дати (РРРР-ММ-ДД)').test('is-valid-date', 'Введіть дійсну дату', (value) => {
        if (!value) return false;
        const date = new Date(value);
        return !isNaN(date.getTime()) && date.getFullYear() > 1900 && date.getFullYear() < 2100;
    }),
  notes: yup.string().nullable().default(null),
  current_employee_id: yup.number().nullable().default(null),
});


export default function AddAssetInstanceModal({
  open,
  onClose,
  onSubmitSuccess,
  assetType,
}: AddAssetInstanceModalProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  // --- Завантажуємо список співробітників для вибору утримувача ---
  const { data: employees } = useSWR<any[]>('/api/employees');
  const activeEmployees = React.useMemo(() => {
    return (employees || []).sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [employees]);

  // --- React Hook Form ---
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AssetInstanceAddFormShape>({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      inventoryNumber: '',
      quantity: 1,
      unit_cost: '',
      purchase_date: '',
      notes: null,
      current_employee_id: null,
    },
  });

  React.useEffect(() => {
    if (open) {
        const today = new Date().toISOString().split('T')[0];
        reset({
            inventoryNumber: '', quantity: 1, unit_cost: '',
            purchase_date: today, notes: null,
            current_employee_id: null,
        });
        setSubmitError(null);
    }
  }, [open, assetType, reset]);

  const onSubmit: SubmitHandler<AssetInstanceAddFormShape> = async (data) => {
    if (!assetType) { setSubmitError("Тип активу не визначено."); return; }

    const unitCostAsNumber = Number(data.unit_cost.replace(',', '.'));
    if (isNaN(unitCostAsNumber) || unitCostAsNumber < 0) {
         setSubmitError("Некоректна вартість за одиницю.");
         return;
     }

    setIsSubmitting(true);
    setSubmitError(null);

    const payload = {
        assetTypeId: assetType.id,
        inventoryNumber: data.inventoryNumber,
        quantity: data.quantity,
        unit_cost: unitCostAsNumber,
        purchase_date: data.purchase_date,
        notes: data.notes?.trim() || null,
        current_employee_id: data.current_employee_id,
    };

    try {
      const response = await fetch(`/api/asset-instances`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) { throw new Error(result.message || `HTTP error! status: ${response.status}`); }
      onSubmitSuccess(result as AssetInstanceApiResponse);
      onClose();
    } catch (error) {
      console.error('Failed to add asset instance:', error);
      setSubmitError(error instanceof Error ? error.message : 'Сталася невідома помилка.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => { if (!isSubmitting) onClose(); };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Додати Екземпляр: {assetType?.name || '...'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent>
          {submitError && ( <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert> )}

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
              <Controller name="inventoryNumber" control={control} render={({ field }) => ( <TextField {...field} margin="dense" label="Інвентарний Номер" type="text" fullWidth variant="outlined" required autoFocus error={!!errors.inventoryNumber} helperText={errors.inventoryNumber?.message} disabled={isSubmitting} /> )} />
            </Box>

             <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
              <Controller name="quantity" control={control} render={({ field }) => ( <TextField {...field} value={field.value ?? 1} onChange={(e) => { const val = e.target.value; field.onChange(val === '' ? '' : parseInt(val, 10) || 1); }} margin="dense" label="Кількість (шт.)" type="number" fullWidth variant="outlined" required error={!!errors.quantity} helperText={errors.quantity?.message} disabled={isSubmitting} InputProps={{ inputProps: { min: 1 } }} /> )} />
            </Box>

             <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
              <Controller name="unit_cost" control={control} render={({ field }) => ( <TextField {...field} margin="dense" label="Вартість за одиницю (грн)" type="text" inputMode="decimal" fullWidth variant="outlined" required error={!!errors.unit_cost} helperText={errors.unit_cost?.message} disabled={isSubmitting} /> )} />
            </Box>

             <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
              <Controller name="purchase_date" control={control} render={({ field }) => ( <TextField {...field} margin="dense" label="Дата Придбання" type="date" fullWidth variant="outlined" required error={!!errors.purchase_date} helperText={errors.purchase_date?.message} disabled={isSubmitting} InputLabelProps={{ shrink: true }} /> )} />
            </Box>

            <Box sx={{ width: '100%' }}>
               <Controller
                name="notes"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    value={field.value ?? ''}
                    margin="dense" label="Примітки" type="text" fullWidth multiline rows={2} variant="outlined"
                    error={!!errors.notes} helperText={errors.notes?.message} disabled={isSubmitting}
                   />
                 )}
               />
            </Box>

            <Box sx={{ width: '100%' }}>
              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle2" gutterBottom sx={{ mt: 1 }}>Кому видати (утримувач)</Typography>
              <Controller
                name="current_employee_id"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth margin="dense" error={!!errors.current_employee_id} disabled={isSubmitting}>
                    <InputLabel id="holder-select-label">Оберіть співробітника</InputLabel>
                    <Select
                      {...field}
                      labelId="holder-select-label"
                      label="Оберіть співробітника"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                    >
                      <MenuItem value=""><em>Не видавати (залишити на складі за МВО)</em></MenuItem>
                      {activeEmployees.map((emp) => (
                        <MenuItem key={emp.id} value={emp.id}>
                          {emp.full_name} {emp.is_responsible ? '(МВО)' : ''}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.current_employee_id && <FormHelperText>{errors.current_employee_id.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ padding: '16px 24px' }}>
          <Button onClick={handleClose} disabled={isSubmitting} color="inherit"> Скасувати </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}> {isSubmitting ? <CircularProgress size={24} color="inherit" /> : 'Додати'} </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

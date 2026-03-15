// components/ReturnAssetModal.tsx
'use client';

import * as React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

interface ReturnAssetModalProps {
  open: boolean;
  onClose: () => void;
  assetName: string;
  inventoryNumber: string;
  onConfirm: (notes: string) => Promise<void>;
}

export default function ReturnAssetModal({ open, onClose, assetName, inventoryNumber, onConfirm }: ReturnAssetModalProps) {
  const [notes, setNotes] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm(notes);
      setNotes('');
      onClose();
    } catch (error) {
      console.error('Failed to return asset:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Повернення активу на склад</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body1" gutterBottom>
          Ви впевнені, що хочете повернути <strong>{assetName}</strong> (Інв. №: {inventoryNumber}) на склад?
        </Typography>
        <TextField
          label="Примітки щодо стану (напр. подряпини, справність)"
          multiline
          rows={3}
          fullWidth
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          sx={{ mt: 2 }}
          placeholder="Вкажіть стан активу при поверненні..."
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>Скасувати</Button>
        <Button onClick={handleSubmit} variant="contained" color="primary" disabled={isSubmitting}>
          {isSubmitting ? <CircularProgress size={24} /> : 'Підтвердити повернення'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

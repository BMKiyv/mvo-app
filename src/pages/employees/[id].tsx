// pages/employees/[id].tsx
'use client';

import * as React from 'react';
import { useRouter } from 'next/router';
import useSWR, { useSWRConfig } from 'swr'; // Import useSWRConfig for mutate

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert'; // Import Alert
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import Snackbar from '@mui/material/Snackbar'; // For notifications

// MUI Icons
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import KeyboardReturnIcon from '@mui/icons-material/KeyboardReturn';
import Link from 'next/link'; // Use NextLink for navigation
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

// Import the Issue Asset Modal component
import IssueAssetModal from '../../components/IssueAssetModal'; // Adjust path if necessary
import ReturnAssetModal from '../../components/ReturnAssetModal';


// --- Fetcher function ---
const fetcher = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) {
        const error = new Error('An error occurred while fetching the data.');
        try { (error as any).info = await res.json(); } catch (e) { /* Ignore */ }
        (error as any).status = res.status;
        throw error;
    }
    if (res.status === 204 || res.headers.get('content-length') === '0') return null;
    return res.json();
};

// --- Types from API ---
type EmployeeDetailsData = {
  id: number; full_name: string; position: string | null; contact_info: string | null;
  is_active: boolean; is_responsible: boolean; created_at: string;
};
type AssignedAssetData = {
  instanceId: number; inventoryNumber: string; assetTypeName: string;
};
// Type for the data returned by the assign API
type AssignedInstanceData = {
    id: number;
    assetTypeName?: string;
    inventoryNumber: string;
    // Add other fields if returned by API and needed
};

// Define the type for Snackbar state, including 'warning' severity
type SnackbarState = {
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning'; // Added 'warning'
} | null;


export default function EmployeeDetailPage() {
  const router = useRouter();
  const { mutate } = useSWRConfig(); // Get mutate function from SWR
  const { id } = router.query;
  const employeeId = typeof id === 'string' ? parseInt(id, 10) : null;

  // --- State for Issue/Return Modals ---
  const [isIssueModalOpen, setIsIssueModalOpen] = React.useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = React.useState(false);
  const [selectedReturnAsset, setSelectedReturnAsset] = React.useState<AssignedAssetData | null>(null);

  // --- State for Snackbar Notifications (using updated type) ---
  const [snackbar, setSnackbar] = React.useState<SnackbarState>(null);


  // Fetch employee details
  const employeeDetailsUrl = employeeId ? `/api/employees/${employeeId}` : null;
  const { data: employee, error: employeeError, isLoading: isLoadingEmployee } = useSWR<EmployeeDetailsData>(
    employeeDetailsUrl,
    fetcher
  );

  // Fetch assigned assets
  const assignedAssetsUrl = employeeId ? `/api/employees/${employeeId}/assets` : null;
  const { data: assets, error: assetsError, isLoading: isLoadingAssets } = useSWR<AssignedAssetData[]>(
    assignedAssetsUrl,
    fetcher
  );

  // --- Handlers ---
  const handleOpenIssueModal = () => {
      if (employee && employee.is_active) {
          setIsIssueModalOpen(true);
      } else if (employee && !employee.is_active) {
          setSnackbar({ open: true, message: 'Неможливо видати актив неактивному співробітнику.', severity: 'warning' });
      } else {
           setSnackbar({ open: true, message: 'Дані співробітника ще завантажуються.', severity: 'info' });
      }
  };

  const handleCloseIssueModal = () => setIsIssueModalOpen(false);

  const handleOpenReturnModal = (asset: AssignedAssetData) => {
    setSelectedReturnAsset(asset);
    setIsReturnModalOpen(true);
  };

  const handleCloseReturnModal = () => {
    setSelectedReturnAsset(null);
    setIsReturnModalOpen(false);
  };

  const handleConfirmReturn = async (notes: string) => {
    if (!selectedReturnAsset) return;

    try {
      const res = await fetch('/api/asset-instances/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceId: selectedReturnAsset.instanceId, notes }),
      });

      if (!res.ok) throw new Error('Failed to return asset');

      setSnackbar({ open: true, message: `Актив "${selectedReturnAsset.assetTypeName}" успішно повернено на склад!`, severity: 'success' });
      mutate(assignedAssetsUrl);
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: 'Помилка при поверненні активу.', severity: 'error' });
    }
  };

  const handleIssueSuccess = (assignedAsset: AssignedInstanceData) => {
      setSnackbar({ open: true, message: `Актив "${assignedAsset.assetTypeName || assignedAsset.inventoryNumber}" успішно видано!`, severity: 'success' });
      if (assignedAssetsUrl) mutate(assignedAssetsUrl);
  };

   // --- Snackbar Close Handler ---
   const handleCloseSnackbar = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') return;
    setSnackbar(null);
  };

  // --- Render Loading ---
  if (isLoadingEmployee || (employeeId && isLoadingAssets && !assets && !assetsError)) { // Adjusted loading condition
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  // --- Render Error for Employee ---
   if (employeeError) {
     return (
         <Box>
             <Button component={Link} href="/employees" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
                 До списку співробітників
             </Button>
             <Alert severity="error">
                Не вдалося завантажити дані співробітника. {(employeeError as any).info?.message || employeeError.message}
             </Alert>
         </Box>
     );
   }
   // --- Render Not Found for Employee ---
   if (!employee) {
        return (
             <Box>
                <Button component={Link} href="/employees" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
                    До списку співробітників
                </Button>
                <Alert severity="warning">Співробітника не знайдено або він неактивний.</Alert>
            </Box>
        );
   }

  // --- Render Content ---
  return (
    <Box>
        <Button component={Link} href="/employees" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
             До списку співробітників
         </Button>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
         <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
            <Typography variant="h4" component="h1" gutterBottom>
            {employee.full_name}
            </Typography>
            <Box>
                 {employee.is_responsible && <Chip label="Відповідальна особа" color="primary" size="small" sx={{ mr: 1 }} />}
                 <Chip label={employee.is_active ? "Активний" : "Неактивний"} color={employee.is_active ? "success" : "default"} size="small" />
            </Box>
        </Box>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          {employee.position || '(Посада не вказана)'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {employee.contact_info || '(Контактна інформація не вказана)'}
        </Typography>
         <Typography variant="caption" color="text.secondary" display="block" sx={{mt: 1}}>
          Зареєстровано: {new Date(employee.created_at).toLocaleDateString('uk-UA')}
        </Typography>
      </Paper>

      <Divider sx={{ my: 3 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5" component="h2">
          Виданий Інвентар
        </Typography>
        {employee.is_active && (
            <Button
                variant="contained"
                startIcon={<AddShoppingCartIcon />}
                onClick={handleOpenIssueModal}
                >
                Видати Інвентар
            </Button>
        )}
      </Box>

       {isLoadingAssets && !assets && <CircularProgress size={24} sx={{ display: 'block', mx: 'auto' }} />}
       {assetsError && (
            <Alert severity="error" sx={{ mb: 2 }}>
                Не вдалося завантажити список активів. {(assetsError as any).info?.message || assetsError.message}
            </Alert>
       )}

      {!isLoadingAssets && assets && (
        assets.length === 0 ? (
          <Typography sx={{ textAlign: 'center', mt: 3, color: 'text.secondary' }}>
            Поки нічого не видавали.
          </Typography>
        ) : (
          <TableContainer component={Paper} elevation={2}>
            <Table sx={{ minWidth: 650 }}>
              <TableHead sx={{ backgroundColor: 'action.hover' }}>
                <TableRow>
                  <TableCell>Назва Активу</TableCell>
                  <TableCell>Інвентарний Номер</TableCell>
                  <TableCell align="right">Дії</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assets.map((asset) => (
                  <TableRow key={asset.instanceId}>
                    <TableCell component="th" scope="row">{asset.assetTypeName}</TableCell>
                    <TableCell>{asset.inventoryNumber}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Повернути на склад">
                        <IconButton 
                          color="primary" 
                          onClick={() => handleOpenReturnModal(asset)}
                          size="small"
                        >
                          <KeyboardReturnIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )
      )}

       <IssueAssetModal
            open={isIssueModalOpen}
            onClose={handleCloseIssueModal}
            employeeId={employeeId}
            employeeName={employee?.full_name || ''}
            onSubmitSuccess={handleIssueSuccess}
       />

       {selectedReturnAsset && (
         <ReturnAssetModal
            open={isReturnModalOpen}
            onClose={handleCloseReturnModal}
            assetName={selectedReturnAsset.assetTypeName}
            inventoryNumber={selectedReturnAsset.inventoryNumber}
            onConfirm={handleConfirmReturn}
         />
       )}

       {snackbar && (
           <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
             <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
               {snackbar.message}
             </Alert>
           </Snackbar>
       )}
    </Box>
  );
}

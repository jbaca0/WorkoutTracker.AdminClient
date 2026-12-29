import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import type Feedback from '../../Domain/Feedback'
import { FeedbackStatus, FeedbackStatusLabels } from '../../Enums/FeedbackStatus'
import { FeedbackType, FeedbackTypeLabels } from '../../Enums/FeedbackType'
import { FeedbackService } from '../../Services/FeedbackService'

/** Mirrors Feedback.MaxDismissReasonLength on the server, which rejects anything longer. */
const MAX_REASON_LENGTH = 500

type StatusFilter = FeedbackStatus | 'all'

// Clustered and Linked join these once triage exists.
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: FeedbackStatus.New, label: 'New' },
  { value: FeedbackStatus.Dismissed, label: 'Dismissed' },
  { value: 'all', label: 'All' },
]

const typeColors: Record<FeedbackType, 'default' | 'info' | 'error'> = {
  [FeedbackType.Bug]: 'error',
  [FeedbackType.Idea]: 'info',
  [FeedbackType.Other]: 'default',
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export default function FeedbackPage() {
  // Null until the first load finishes, so "No feedback found" never flashes up early.
  const [feedback, setFeedback] = useState<Feedback[] | null>(null)
  const [totalCount, setTotalCount] = useState(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(FeedbackStatus.New)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(25)
  const [reloadKey, setReloadKey] = useState(0)
  const [error, setError] = useState('')

  // Dismiss dialog state
  const [dismissing, setDismissing] = useState<Feedback | null>(null)
  const [reason, setReason] = useState('')
  const [dismissError, setDismissError] = useState('')

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Set on cleanup, so a slow response can't replace the results of a newer filter.
    let stale = false

    async function loadData() {
      try {
        const response = await FeedbackService.getFeedback({
          status: statusFilter === 'all' ? undefined : statusFilter,
          limit: rowsPerPage,
          offset: page * rowsPerPage,
        })
        if (stale) return

        // Dismissing the last item on the last page leaves that page empty.
        if (response.feedback.length === 0 && response.totalCount > 0) {
          setPage(Math.ceil(response.totalCount / rowsPerPage) - 1)
          return
        }
        setFeedback(response.feedback)
        setTotalCount(response.totalCount)
        setError('')
      } catch (err) {
        if (!stale) setError(`Couldn't load feedback. ${messageOf(err)}`)
      }
    }

    loadData()
    return () => {
      stale = true
    }
  }, [statusFilter, page, rowsPerPage, reloadKey])

  function handleChangeStatus(value: StatusFilter) {
    setStatusFilter(value)
    setPage(0)
  }

  function handleChangeRowsPerPage(event: React.ChangeEvent<HTMLInputElement>) {
    setRowsPerPage(parseInt(event.target.value, 10))
    setPage(0)
  }

  function openDismissDialog(item: Feedback) {
    setReason('')
    setDismissError('')
    setDismissing(item)
  }

  async function handleDismiss() {
    if (!dismissing) return
    setSaving(true)
    setDismissError('')
    try {
      await FeedbackService.dismissFeedback(dismissing.Id, reason)
      setDismissing(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      setDismissError(messageOf(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleRestore(item: Feedback) {
    setSaving(true)
    try {
      await FeedbackService.restoreFeedback(item.Id)
      setReloadKey((key) => key + 1)
    } catch (err) {
      setError(`Couldn't restore feedback. ${messageOf(err)}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container sx={{ mt: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">Feedback</Typography>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="feedback-status-label">Status</InputLabel>
          <Select
            labelId="feedback-status-label"
            label="Status"
            value={statusFilter}
            onChange={(e) => handleChangeStatus(e.target.value)}
          >
            {STATUS_FILTERS.map(({ value, label }) => (
              <MenuItem key={value} value={value}>{label}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Received</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Area</TableCell>
              <TableCell>Feedback</TableCell>
              <TableCell>From</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {feedback?.map((item) => (
              <TableRow key={item.Id} sx={{ verticalAlign: 'top' }}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{item.CreatedAt.toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={FeedbackTypeLabels[item.Type]} size="small" color={typeColors[item.Type]} />
                </TableCell>
                <TableCell>{item.AreaLabel}</TableCell>
                <TableCell sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', minWidth: 240 }}>
                  {item.Body}
                  {item.Status !== FeedbackStatus.New && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {[FeedbackStatusLabels[item.Status], item.DismissReason].filter(Boolean).join(': ')}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  {item.UserEmail ?? 'Deleted user'}
                  <Typography variant="body2" color="text.secondary">{item.DeviceLabel}</Typography>
                </TableCell>
                <TableCell align="right">
                  {item.Status === FeedbackStatus.New && (
                    <Button size="small" disabled={saving} onClick={() => openDismissDialog(item)}>
                      Dismiss
                    </Button>
                  )}
                  {item.Status === FeedbackStatus.Dismissed && (
                    <Button size="small" disabled={saving} onClick={() => handleRestore(item)}>
                      Restore
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {feedback?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">No feedback found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={(_, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[25, 50, 100]}
      />

      {/* Dismiss Dialog */}
      <Dialog open={dismissing !== null} onClose={() => setDismissing(null)} fullWidth maxWidth="sm">
        <DialogTitle>Dismiss Feedback</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', mb: 2 }}>
            {dismissing?.Body}
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            margin="dense"
            label="Reason (optional)"
            helperText="Only admins see this. You can restore the feedback later."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            slotProps={{ htmlInput: { maxLength: MAX_REASON_LENGTH } }}
          />
          {dismissError && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {dismissError}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDismissing(null)}>Cancel</Button>
          <Button onClick={handleDismiss} variant="contained" disabled={saving}>
            Dismiss
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

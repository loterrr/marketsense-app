import { useState } from 'react';
import axios from 'axios';
import { 
  AppBar, Toolbar, Typography, Container, Grid, Card, CardContent, Button, 
  TextField, Box, Alert, Chip, Paper, CircularProgress, CssBaseline,
  Snackbar, ThemeProvider, createTheme, Fade, Grow
} from '@mui/material';
import { 
  CloudUpload, TrendingUp, Psychology, Analytics, Storage, 
  CheckCircle, ErrorOutline, WarningAmber, AutoGraph
} from '@mui/icons-material';
import { 
  ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Scatter 
} from 'recharts';

// IMPORT THE NEW CONFIG FILE
import API_URL from './config';

// --- THEME CONFIGURATION ---
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#4f46e5' }, // Indigo 600
    secondary: { main: '#ec4899' }, // Pink 500
    background: { default: '#f8fafc', paper: '#ffffff' },
    text: { primary: '#1e293b', secondary: '#64748b' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.5px' },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: { boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8, padding: '10px 20px' },
      },
    },
  },
});

function App() {
  const [activeTool, setActiveTool] = useState('forecast');
  
  // Sentiment State
  const [keyword, setKeyword] = useState('');
  const [text, setText] = useState('');
  const [sentimentResult, setSentimentResult] = useState(null);

  // Upload State
  const [file, setFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // UX State
  const [dragActive, setDragActive] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // --- HANDLERS ---

  const showMessage = (msg, type = 'info') => {
    setSnackbar({ open: true, message: msg, severity: type });
  };

  const analyzeSentiment = async () => {
    if (!keyword || !text) return showMessage("Please fill in both fields", "warning");
    try {
      setLoading(true);
      // USE API_URL HERE
      const res = await axios.post(`${API_URL}/analyze-trend?keyword=${keyword}&sample_text=${text}`);
      setSentimentResult(res.data);
      showMessage("Sentiment analysis complete", "success");
    } catch (err) { showMessage("Connection failed. Is backend running?", "error"); }
    finally { setLoading(false); }
  };

  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "text/csv" || droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
        showMessage("File attached successfully", "success");
      } else {
        showMessage("Please upload a CSV file", "warning");
      }
    }
  };

  const processFile = async () => {
    if (!file) return;
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('file', file);
      // USE API_URL HERE
      const res = await axios.post(`${API_URL}/upload-analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.status === 'error') throw new Error(res.data.message);
      
      setUploadResult(res.data);
      showMessage("Forecast generated successfully", "success");
    } catch (err) { showMessage(err.message || "Analysis failed", "error"); }
    finally { setLoading(false); }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, border: '1px solid #e2e8f0' }}>
          <Typography variant="body2" color="textSecondary">{new Date(label).toLocaleDateString()}</Typography>
          <Typography variant="h6" color="primary">{payload[0].value.toLocaleString()}</Typography>
          {payload.length > 1 && (
             <Typography variant="caption" color="error" fontWeight="bold">⚠ ANOMALY DETECTED</Typography>
          )}
        </Paper>
      );
    }
    return null;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ flexGrow: 1, minHeight: '100vh', pb: 10 }}>
        
        {/* --- HEADER --- */}
        <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid #e2e8f0', bgcolor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(8px)' }}>
          <Toolbar>
            <Box display="flex" alignItems="center" sx={{ flexGrow: 1 }}>
              <Box sx={{ p: 1, bgcolor: 'primary.main', borderRadius: 2, mr: 2, color: 'white', display: 'flex' }}>
                <Analytics fontSize="small" />
              </Box>
              <Typography variant="h6" sx={{ color: '#1e293b', letterSpacing: '-0.5px' }}>
                MarketSense <Box component="span" sx={{ color: 'primary.main' }}>AI</Box>
              </Typography>
            </Box>
            <Button 
              color={activeTool === 'forecast' ? 'primary' : 'inherit'} 
              onClick={() => setActiveTool('forecast')} 
              startIcon={<TrendingUp />}
              sx={{ mr: 1, bgcolor: activeTool === 'forecast' ? 'primary.50' : 'transparent' }}
            >
              Forecast
            </Button>
            <Button 
              color={activeTool === 'sentiment' ? 'primary' : 'inherit'} 
              onClick={() => setActiveTool('sentiment')} 
              startIcon={<Psychology />}
              sx={{ bgcolor: activeTool === 'sentiment' ? 'primary.50' : 'transparent' }}
            >
              Sentiment
            </Button>
          </Toolbar>
        </AppBar>

        <Container maxWidth="xl" sx={{ mt: 5 }}>
          
          {/* --- VIEW: FORECAST ENGINE --- */}
          {activeTool === 'forecast' && (
            <Fade in={true}>
              <Grid container spacing={4}>
                {/* Left Panel: Upload */}
                <Grid item xs={12} md={4} lg={3}>
                  <Box>
                    <Typography variant="h4" gutterBottom>Data Intelligence</Typography>
                    <Typography variant="body2" color="textSecondary" paragraph>
                      Upload your raw sales data. Our AI detects trends and flags anomalies automatically.
                    </Typography>
                    
                    <Card sx={{ mt: 3, border: dragActive ? '2px dashed #4f46e5' : '2px dashed #cbd5e1', bgcolor: dragActive ? '#eef2ff' : 'white', transition: 'all 0.2s' }}>
                      <CardContent 
                        onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
                        sx={{ textAlign: 'center', py: 5, cursor: 'pointer' }}
                      >
                        <input type="file" accept=".csv" onChange={(e) => { setFile(e.target.files[0]); showMessage("File attached", "success"); }} style={{ display: 'none' }} id="file-upload" />
                        <label htmlFor="file-upload" style={{ width: '100%', height: '100%', cursor: 'pointer' }}>
                          <CloudUpload sx={{ fontSize: 48, color: dragActive ? 'primary.main' : '#94a3b8', mb: 2 }} />
                          <Typography variant="h6" color="textPrimary">
                            {file ? file.name : "Drop CSV here"}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            or click to browse
                          </Typography>
                        </label>
                      </CardContent>
                    </Card>

                    <Button 
                      variant="contained" fullWidth size="large" 
                      onClick={processFile}
                      disabled={!file || loading}
                      sx={{ mt: 3, height: 50, boxShadow: '0 10px 15px -3px rgba(79, 70, 229, 0.3)' }}
                    >
                      {loading ? <CircularProgress size={24} color="inherit" /> : "Run AI Analysis"}
                    </Button>
                  </Box>
                </Grid>

                {/* Right Panel: Results */}
                <Grid item xs={12} md={8} lg={9}>
                  {uploadResult ? (
                    <Grow in={true}>
                      <Box>
                        {/* ANOMALY ALERT BANNER */}
                        {uploadResult.anomalies && uploadResult.anomalies.length > 0 && (
                          <Alert 
                            severity="warning" 
                            icon={<WarningAmber fontSize="inherit" />}
                            sx={{ mb: 3, borderRadius: 2, border: '1px solid #fdba74', bgcolor: '#fff7ed' }}
                          >
                            <Typography variant="subtitle2" fontWeight="bold">
                              Anomaly Detected!
                            </Typography>
                            <Typography variant="body2">
                              We found {uploadResult.anomalies.length} data points that deviate significantly from the norm. Check the red dots on the chart.
                            </Typography>
                          </Alert>
                        )}

                        {/* Summary Cards */}
                        <Grid container spacing={3} sx={{ mb: 4 }}>
                          <Grid item xs={12} sm={4}>
                            <Card>
                              <CardContent>
                                <Typography variant="caption" color="textSecondary" fontWeight="bold">PREDICTED NEXT PERIOD</Typography>
                                <Typography variant="h4" sx={{ mt: 1, color: 'primary.main' }}>
                                  {Math.round(uploadResult.next_period_forecast).toLocaleString()}
                                </Typography>
                                <Box display="flex" alignItems="center" mt={1}>
                                  <AutoGraph fontSize="small" color="success" sx={{ mr: 0.5 }} />
                                  <Typography variant="body2" color="success.main">High Confidence</Typography>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Card>
                              <CardContent>
                                <Typography variant="caption" color="textSecondary" fontWeight="bold">MARKET TREND</Typography>
                                <Typography variant="h4" sx={{ mt: 1 }}>
                                  {uploadResult.trend}
                                </Typography>
                                <Chip 
                                  label={uploadResult.growth_rate > 0 ? "+ Growth" : "- Decline"} 
                                  size="small" 
                                  color={uploadResult.growth_rate > 0 ? "success" : "warning"} 
                                  sx={{ mt: 1 }} 
                                />
                              </CardContent>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Card>
                              <CardContent>
                                <Typography variant="caption" color="textSecondary" fontWeight="bold">ANOMALIES</Typography>
                                <Typography variant="h4" sx={{ mt: 1, color: uploadResult.anomalies && uploadResult.anomalies.length > 0 ? 'error.main' : 'success.main' }}>
                                  {uploadResult.anomalies ? uploadResult.anomalies.length : 0}
                                </Typography>
                                <Typography variant="body2" color="textSecondary" mt={1}>Alerts generated</Typography>
                              </CardContent>
                            </Card>
                          </Grid>
                        </Grid>

                        {/* ADVANCED CHART */}
                        <Paper sx={{ p: 3, height: 450, borderRadius: 4 }}>
                          <Box display="flex" justifyContent="space-between" mb={2}>
                            <Typography variant="h6">Historical Trend & Anomalies</Typography>
                            <Box display="flex" gap={1}>
                              <Chip label="Trend" size="small" sx={{ bgcolor: '#4f46e5', color: 'white' }} />
                              {uploadResult.anomalies && uploadResult.anomalies.length > 0 && <Chip label="Anomaly" size="small" sx={{ bgcolor: 'red', color: 'white' }} />}
                            </Box>
                          </Box>
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={uploadResult.history}>
                              <defs>
                                <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                              <XAxis 
                                dataKey="date" 
                                axisLine={false} tickLine={false} 
                                tickFormatter={(str) => new Date(str).toLocaleDateString(undefined, {month:'short', day:'numeric'})} 
                                minTickGap={30}
                              />
                              <YAxis axisLine={false} tickLine={false} />
                              <Tooltip content={<CustomTooltip />} />
                              
                              <Area type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
                              
                              {/* SCATTER PLOT FOR RED ANOMALY DOTS */}
                              <Scatter 
                                data={uploadResult.anomalies} 
                                fill="red" 
                                shape="circle"
                              />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </Paper>
                      </Box>
                    </Grow>
                  ) : (
                    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="400px" sx={{ bgcolor: 'background.paper', borderRadius: 4, border: '1px dashed #cbd5e1' }}>
                      <Storage sx={{ fontSize: 60, color: '#e2e8f0', mb: 2 }} />
                      <Typography variant="h6" color="textSecondary">No Analysis Running</Typography>
                      <Typography variant="body2" color="textSecondary">Upload a CSV file to see the interactive dashboard.</Typography>
                    </Box>
                  )}
                </Grid>
              </Grid>
            </Fade>
          )}

          {/* --- VIEW: SENTIMENT ENGINE --- */}
          {activeTool === 'sentiment' && (
            <Fade in={true}>
              <Container maxWidth="md">
                <Box textAlign="center" mb={5}>
                  <Typography variant="h4" fontWeight="bold" gutterBottom>Customer Sentiment Engine</Typography>
                  <Typography color="textSecondary">Decode customer feedback instantly using our NLP pipeline.</Typography>
                </Box>
                
                <Card sx={{ p: 2 }}>
                  <CardContent>
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField 
                          fullWidth label="Topic / Brand Name" 
                          variant="outlined" 
                          value={keyword} onChange={(e) => setKeyword(e.target.value)}
                          InputProps={{ startAdornment: <Box mr={1} color="text.secondary">#</Box> }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField 
                          fullWidth label="Paste Reviews, Tweets, or Feedback" 
                          multiline rows={6} 
                          variant="outlined"
                          placeholder="e.g., 'I absolutely love this product, it changed my life!'"
                          value={text} onChange={(e) => setText(e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <Button 
                          variant="contained" size="large" fullWidth 
                          onClick={analyzeSentiment} 
                          disabled={loading}
                          sx={{ height: 50, bgcolor: 'secondary.main', '&:hover': { bgcolor: 'secondary.dark' } }}
                        >
                          {loading ? <CircularProgress size={24} color="inherit" /> : "Analyze Sentiment"}
                        </Button>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>

                {sentimentResult && (
                  <Grow in={true}>
                    <Card sx={{ mt: 4, bgcolor: sentimentResult.sentiment.score > 0 ? '#f0fdf4' : '#fef2f2', border: '1px solid', borderColor: sentimentResult.sentiment.score > 0 ? '#bbf7d0' : '#fecaca' }}>
                      <CardContent sx={{ textAlign: 'center', py: 4 }}>
                        {sentimentResult.sentiment.score > 0 
                          ? <CheckCircle sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
                          : <ErrorOutline sx={{ fontSize: 60, color: 'error.main', mb: 2 }} />
                        }
                        <Typography variant="h5" fontWeight="bold" gutterBottom>
                          {sentimentResult.sentiment.label}
                        </Typography>
                        <Box display="flex" justifyContent="center" gap={4} mt={3}>
                          <Box>
                            <Typography variant="caption" color="textSecondary" display="block">CONFIDENCE</Typography>
                            <Typography variant="h6">{Math.abs(sentimentResult.sentiment.score * 100).toFixed(1)}%</Typography>
                          </Box>
                          <Box>
                            <Typography variant="caption" color="textSecondary" display="block">INTENSITY</Typography>
                            <Typography variant="h6">{Math.abs(sentimentResult.sentiment.score) > 0.5 ? "High" : "Moderate"}</Typography>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grow>
                )}
              </Container>
            </Fade>
          )}

        </Container>

        {/* NOTIFICATIONS */}
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%', borderRadius: 2 }}>
            {snackbar.message}
          </Alert>
        </Snackbar>

      </Box>
    </ThemeProvider>
  );
}

export default App;
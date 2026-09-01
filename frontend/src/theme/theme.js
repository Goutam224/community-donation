import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  shape: {
    borderRadius: 20,
  },

  typography: {
    fontFamily: "Inter, sans-serif",

    h4: {
      fontWeight: 700,
    },

    h5: {
      fontWeight: 700,
    },

    h6: {
      fontWeight: 600,
    },
  },

  palette: {
    primary: {
      main: "#6366F1",
    },

    secondary: {
      main: "#8B5CF6",
    },

    background: {
      default: "#F8FAFC",
    },
  },

  components: {


    
   components: {
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 24,
        boxShadow: "0 10px 30px rgba(0,0,0,.06)",
      },
    },
  },

  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 14,
        textTransform: "none",
        fontWeight: 600,
        height: 46,
      },
    },
  },

  MuiTextField: {
    defaultProps: {
      variant: "outlined",
      fullWidth: true,
    },
  },

  MuiInputLabel: {
    styleOverrides: {
      root: {
        backgroundColor: "#fff",
        paddingLeft: 4,
        paddingRight: 4,
      },
    },
  },

  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 12,
      },
      notchedOutline: {
        borderWidth: "1.5px",
      },
    },
  },
},
  },
});

export default theme;
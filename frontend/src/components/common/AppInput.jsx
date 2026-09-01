import React, { forwardRef } from "react";
import { TextField, InputAdornment } from "@mui/material";

const AppInput = forwardRef(function AppInput(
  {
    label,
    name,
    type = "text",
    placeholder,
    value,
    defaultValue,
    onChange,
    onBlur,
    error = false,
    helperText,
    startIcon,
    endIcon,
    startAdornment,
    endAdornment,
    select = false,
    children,
    multiline = false,
    rows = 1,
    fullWidth = true,
    required = false,
    disabled = false,
    sx = {},
    InputProps = {},
    InputLabelProps = {},
    SelectProps = {},
    ...props
  },
  ref
) {
  // Compose start and end adornments
  const start = startIcon ? (
    <InputAdornment position="start" sx={{ color: "text.secondary" }}>
      {startIcon}
    </InputAdornment>
  ) : (
    startAdornment
  );

  const end = endIcon ? (
    <InputAdornment position="end" sx={{ color: "text.secondary" }}>
      {endIcon}
    </InputAdornment>
  ) : (
    endAdornment
  );

  // Automatically determine if the label should shrink
  const isDateType = type === "date" || type === "datetime-local" || type === "time";
  const shouldShrink =
    isDateType ||
    select ||
    (value !== undefined && value !== null && value !== "") ||
    (defaultValue !== undefined && defaultValue !== null && defaultValue !== "") ||
    Boolean(InputLabelProps?.shrink);

  return (
    <TextField
      ref={ref}
      name={name}
      label={label}
      type={type}
      placeholder={placeholder}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      onBlur={onBlur}
      error={Boolean(error)}
      helperText={helperText}
      select={select}
      multiline={multiline}
      rows={rows}
      fullWidth={fullWidth}
      required={required}
      disabled={disabled}
      variant="outlined"
      SelectProps={{
        displayEmpty: true,
        ...SelectProps,
      }}
      InputProps={{
        startAdornment: start,
        endAdornment: end,
        ...InputProps,
        sx: {
          borderRadius: "12px",
          transition: "all 0.2s ease-in-out",
          fontSize: "0.95rem",
          width: "100%",
          "& fieldset": {
            borderColor: "divider",
            borderWidth: "1.5px",
          },
          "&:hover fieldset": {
            borderColor: "primary.main",
          },
          "&.Mui-focused fieldset": {
            borderColor: "primary.main",
            borderWidth: "2px",
            boxShadow: "0 0 0 4px rgba(99, 102, 241, 0.15)",
          },
          ...InputProps.sx,
        },
      }}
      slotProps={{
        inputLabel: {
          shrink: shouldShrink ? true : undefined,
          sx: {
            fontWeight: 600,
            backgroundColor: (theme) =>
              theme.palette.mode === "dark" ? "#1e293b" : "#ffffff",
            px: 0.6,
            borderRadius: "4px",
            ...InputLabelProps?.sx,
          },
        },
      }}
      InputLabelProps={{
        shrink: shouldShrink ? true : undefined,
        ...InputLabelProps,
        sx: {
          fontWeight: 600,
          backgroundColor: (theme) =>
            theme.palette.mode === "dark" ? "#1e293b" : "#ffffff",
          px: 0.6,
          borderRadius: "4px",
          ...InputLabelProps?.sx,
        },
      }}
      sx={{
        width: "100%",
        "& .MuiInputLabel-root": {
          zIndex: 1,
        },
        "& .MuiInputLabel-shrink": {
          backgroundColor: (theme) =>
            theme.palette.mode === "dark" ? "#1e293b" : "#ffffff",
          px: 0.6,
          borderRadius: "4px",
        },
        "& .MuiOutlinedInput-root": {
          width: "100%",
        },
        "& .MuiSelect-select": {
          display: "flex",
          alignItems: "center",
          width: "100%",
        },
        "& .MuiFormHelperText-root": {
          marginLeft: "4px",
          marginTop: "6px",
          fontSize: "0.8rem",
          fontWeight: 500,
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </TextField>
  );
});

export default AppInput;

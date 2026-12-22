import React, { useEffect } from "react";
import { Stack, Typography, Checkbox } from "@mui/material";
import "./styles.css";

export default function CheckboxField({
  label,
  value,
  checked,
  onChange,
  disabled = false,
  color = "primary",
  variant = "standard"
}) {
  return <>
    <Stack direction="row" alignItems="center" spacing={1.5}
      className={`checkbox-content checkbox-variant-${variant} checkbox-color-${color} ${checked ? 'checkbox-checked' : ''} ${disabled ? 'checkbox-disabled' : ''}`}
    >
      <Checkbox
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        disableRipple
        value={value}
        sx={{ p: 0 }}
        color={color}
      />
      <Typography variant="subtitle1" sx={{ color, fontWeight: 500 }} className={`checkbox-label-${color} ${disabled ? 'checkbox-label-disabled' : ''}`}>
        {label}
      </Typography>
    </Stack>
  </>
}
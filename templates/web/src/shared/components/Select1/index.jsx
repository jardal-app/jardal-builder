import React from "react";
import {
  FormControl,
  InputLabel,
  Select as SelectMUI,
  MenuItem,
  FormHelperText,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import "./style.css";

export default function Select({
  label,
  options = [],
  color = "primary",
  field = "name",
  value,
  setValue,
  variant = "standard",
  size = "small",
  fullWidth = true,
  disabled = false,
  error = false,
  helperText,
}) {
  const { t } = useTranslation();
  const isObject = (o) => o && typeof o === "object" && "_id" in o;

  return (
    <FormControl
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      error={error}
    >
      <InputLabel className={`select-field-label-${color}`}>{label}</InputLabel>
      <SelectMUI
        className={`select-field`}
        color={color}
        label={label}
        value={value ?? ""}
        displayEmpty
        onChange={(e) => setValue(e.target.value)}
        renderValue={(selected) => {
          const opt = options.find((o) =>
            isObject(o) ? o._id === selected : o === selected
          );
          return opt ? (isObject(opt) ? opt[field] : opt) : "";
        }}
      >
        <MenuItem value="">
          <em>{options.length ? "—" : t("Component.Common.NoOptions")}</em>
        </MenuItem>
        {options.map((opt, idx) => (
          <MenuItem key={isObject(opt) ? opt._id : `${idx}-${opt}`} value={isObject(opt) ? opt._id : opt}>
            {isObject(opt) ? opt[field] : opt}
          </MenuItem>
        ))}
      </SelectMUI>
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </FormControl>
  );
}

import { Checkbox, FormControlLabel, FormGroup, FormLabel } from "@mui/material";
import CheckboxField from "../Checkbox";

export default function MultiCheckbox({
  label,
  options,
  field = "name",
  values,
  setValues,
  className,
}) {
  const handleCheck = (val) => {
    if (!values.includes(val)) {
      setValues([...values, val]);
    } else {
      setValues(values.filter((v) => v !== val));
    }
  };

  return (
    <div className={className}>
      {label && (
        <FormLabel component="legend" sx={{ fontSize: "0.85rem", mb: 1 }}>
          {label}
        </FormLabel>
      )}

      <FormGroup
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(4, 1fr)",
            xl: "repeat(5, 1fr)",
          },
          gap: { xs: 1, sm: 2 },
          maxHeight: { xs: 160, sm: 384 }, // antes: max-h-40 sm:max-h-96
          overflowY: "auto",
          pl: 1,
          pb: 1,
          fontSize: { xs: "0.75rem", xl: "0.875rem" },
        }}
      >
        {options.map((option, idx) => {
          const value = option._id ? option._id : option;
          const labelText = option._id ? option[field] : option;

          return (
            <CheckboxField
              key={value || idx}
              label={labelText}
              checked={values.includes(value)}
              onChange={() => handleCheck(value)}
              value={value}
            />
          );
        })}
      </FormGroup>
    </div>
  );
}
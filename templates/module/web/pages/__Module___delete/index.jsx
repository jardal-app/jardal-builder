import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Box, Paper, Stack, Typography, Button } from "@mui/material";
import { useDispatch } from "react-redux";
import { setLoading, showErrors, showSuccess } from "@/app/store/store.slice";
import { get__Module__ById, delete__Module__ } from "@/features/Private/__section__/__module__/api";
import { LabeledIconButton } from "@/shared/components/Button/LabeledIconButton";
import { Icon } from "@/shared/components/Icon/Icon";
import { useTranslation } from 'react-i18next';
/*@slot:imports*/

export default function __Module___delete() {
  // essentials
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const [record, set_record] = useState({});
  const populate = [
    /*@slot:populate*/
    "last_user",
  ];

  useEffect(() => {
    if (!id) return;
    dispatch(setLoading(true));
    get__Module__ById(id, { populate })
      .then((data) => set_record(data ?? {}))
      .catch(() => dispatch(showErrors([t('Common.Errors.ReadFailed')])))
      .finally(() => dispatch(setLoading(false)));
  }, [id, dispatch]);

  const onDelete = () => {
    if (!id) return;
    dispatch(setLoading(true));
    delete__Module__(id)
      .then(() => {
        dispatch(
          showSuccess({
            message: t('Common.Success.Deleted', { entity: t('Modules.__module__.Entity') }),
            redirect: "/dashboard/__module__/list",
            navigate,
          })
        );
      })
      .catch(() => dispatch(showErrors([t('Common.Errors.DeleteFailed', { entity: t('Modules.__module__.Entity') })])))
      .finally(() => dispatch(setLoading(false)));
  };

  return (
    <Box sx={{ px: 2, py: { xs: 1, sm: 2, xl: 4 }, width: "100%" }}>
      <Stack
        direction={{ xs: "column-reverse", sm: "row" }}
        justifyContent="space-between"
        spacing={1.5}
        sx={{
          bgcolor: "grey.50",
          px: 2,
          py: 1,
          borderRadius: 1,
          alignItems: { xs: "flex-start", sm: "center" },
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 600,
            textTransform: "uppercase",
            color: "text.primary",
            letterSpacing: 0.5,
          }}
        >
          {t('Common.Delete', { entity: t('Modules.__module__.Entity') })}
        </Typography>

        <Box sx={{ display: "flex", gap: 1 }}>
          <LabeledIconButton
            id="back_id"
            text={t('Common.Back')}
            icon="ArrowBack"
            description={t('Common.Back')}
            onClick={() => navigate("../__module__/list")}
            variant="contained"
            color="primary"
            position="start"
            sx={{ height: 36, fontSize: "0.8rem", py: 0.5, px: 1.5 }}
          />
        </Box>
      </Stack>

      <Paper
        elevation={0}
        sx={{
          mt: { xs: 1, sm: 3, xl: 4 },
          p: 2,
          borderRadius: 2,
          border: "1px solid",
          borderColor: "grey.200",
          bgcolor: "grey.50",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr auto" },
            alignItems: "center",
            gap: 1,
            p: { xs: 1, sm: 1.5 },
            mb: 2,
            borderRadius: 1,
            bgcolor: "warning.50",
            border: (t) => `1px solid ${t.palette.warning.light}`,
          }}
        >
          <Typography sx={{ fontSize: { xs: 13, sm: 14 }, fontWeight: 600 }}>
            {t('Common.ConfirmDeleteMessage')}
          </Typography>
          <Button
            onClick={onDelete}
            variant="contained"
            color="error"
            startIcon={<Icon name="Delete" />}
            sx={{ justifySelf: { xs: "stretch", sm: "end" }, height: 36 }}
          >
            {t('Common.Delete', { entity: t('Modules.__module__.Entity') })}
          </Button>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(1, minmax(0,1fr))",
              sm: "repeat(4, minmax(0,1fr))",
              xl: "repeat(5, minmax(0,1fr))",
            },
            gap: { xs: 0.5, sm: 1, xl: 2 },
            width: "100%",
          }}
        >
          {/*@slot:details*/}

          <Box
            sx={{
              gridColumn: { xs: "1 / -1" },
              bgcolor: "info.100",
              borderTop: (t) => `1px solid ${t.palette.info.light}`,
              borderBottom: (t) => `1px solid ${t.palette.info.light}`,
              borderRadius: 1,
              mt: { xs: 0.5, sm: 0 },
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: 12, sm: 14 },
                fontWeight: 600,
                lineHeight: 1.6,
                py: { xs: 0.5, sm: 1.5 },
                textAlign: "center",
                color: "text.primary",
              }}
            >
              {t('Common.ActivityInfo')}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: { xs: 11, sm: 12 }, fontWeight: 600, color: "text.secondary" }}>
              {t('Common.Form.LastUser')}
            </Typography>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
              {record?.last_user?.name || "—"}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: { xs: 11, sm: 12 }, fontWeight: 600, color: "text.secondary" }}>
              {t('Common.Form.CreatedAt')}
            </Typography>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
              {record?.createdAt ? new Date(record.createdAt).toLocaleString("__LOCALE__") : "—"}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: { xs: 11, sm: 12 }, fontWeight: 600, color: "text.secondary" }}>
              {t('Common.Form.UpdatedAt')}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Icon name={"Update"} />
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                {record?.updatedAt ? new Date(record.updatedAt).toLocaleString("__LOCALE__") : "—"}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

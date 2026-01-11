import React from "react";
import { Card, CardContent, Box, Typography, Chip, Stack } from "@mui/material";
import { Loan } from "@/types";
import formatFirebaseTimestamp, { calculateDueDate } from "@/utils/dateUtil";
import { getTenuretypeForUI } from "@/utils";

type LoanCardProps = {
  loan: Loan,
  onClick: (loan: Loan) => void
};


export default function LoanCardV2({
  loan,
  onClick
}: LoanCardProps) {
  return (
    <Card
      sx={{
        width: '100%',
        borderRadius: 2,
        boxShadow: 1,
        overflow: "visible",
        position: "relative",
        p: 0,
      }}
      onClick={() => onClick(loan)}
    >
      <CardContent sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h6" component="div" sx={{ fontWeight: 500, color: 'ButtonText' }}>
              {loan.customerName}
            </Typography>
            <Typography variant="h5" component="div" sx={{ fontWeight: 700 }}>
              ₹{loan.loanAmount}
            </Typography>
            
          </Box>
          <Chip
            label={loan.status ? loan.status[0].toUpperCase() + loan.status.slice(1) : 'Unknown'}
            size="small"
            sx={{
              bgcolor: loan.status === "active" ? "#e6fbf0" : undefined,
              color: loan.status === "active" ? "#067a38" : undefined,
              fontWeight: 700,
              borderRadius: 2,
              px: 1.5,
              py: 0.5,
            }}
          />
        </Box>
        <Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Interest: {loan.interestRate}%{` / ${getTenuretypeForUI(loan.tenureType)}`} • Tenure: {loan.tenure} 
            </Typography>
        </Stack>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Loan Date
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {formatFirebaseTimestamp(loan.loanDate)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Due Date
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {calculateDueDate(loan.loanDate, loan.tenure, loan.tenureType)}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

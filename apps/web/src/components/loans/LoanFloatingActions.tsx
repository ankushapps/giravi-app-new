import * as React from 'react';
import { Fab, Box, Tooltip, Zoom, Backdrop } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import FileCopyIcon from '@mui/icons-material/FileCopyOutlined';
import SaveIcon from '@mui/icons-material/Save';
import PrintIcon from '@mui/icons-material/Print';
import ShareIcon from '@mui/icons-material/Share';
import { CurrencyRupee, Payment, WhatsApp } from '@mui/icons-material';

const actions = [
    { icon: <WhatsApp />, name: 'Share', action: 'share', color: '#ff9800' },
    // { icon: <FileCopyIcon />, name: 'Close Loan', action: 'close', color: '#f44336' },
    { icon: <PrintIcon />, name: 'Print', action: 'print', color: '#2196f3' },
    { icon: <CurrencyRupee />, name: 'Record Payment', action: 'payment', color: '#4caf50' },
];

interface ActionProps {
    recordPaymentClick: () => void,
    printclick: () => void,
    whatsappClick: () => void
}


const LoanFloatingActions = ({ 
    recordPaymentClick = () => {},
    printclick = () => {},
    whatsappClick = () => {}
 }) => {
    const [open, setOpen] = React.useState(false);

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        setOpen((prev) => !prev);
    };

    const handleActionClick = (actionType: string, e: React.MouseEvent) => {
        e.stopPropagation();
        console.log('Action clicked:', actionType);
        // TODO: Implement action handlers
        switch (actionType) {
            case 'close':
                console.log('Close loan');
                break;
            case 'payment':
                recordPaymentClick();
                break;
            case 'print':
                printclick();
                break;
            case 'share':
                whatsappClick();
                break;
        }
        setOpen(false);
    };

    const handleBackdropClick = () => {
        setOpen(false);
    };

    return (
        <>
            <Backdrop
                open={open}
                onClick={handleBackdropClick}
                sx={{
                    zIndex: 1200,
                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                }}
            />
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    position: 'fixed',
                    bottom: { xs: 80, sm: 86 },
                    right: 16,
                    zIndex: 1300,
                }}
            >
                {/* Action Buttons */}
                {actions.map((action, index) => (
                    <Zoom
                        key={action.action}
                        in={open}
                        timeout={200}
                        style={{
                            transitionDelay: open ? `${index * 50}ms` : '0ms',
                        }}
                        unmountOnExit
                    >
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                mb: 1,
                            }}
                        >
                            <Tooltip title={action.name} placement="left">
                                <Fab
                                    size="small"
                                    onClick={(e) => handleActionClick(action.action, e)}
                                    sx={{
                                        bgcolor: action.color,
                                        color: 'white',
                                        '&:hover': {
                                            bgcolor: action.color,
                                            filter: 'brightness(0.9)',
                                        },
                                    }}
                                >
                                    {action.icon}
                                </Fab>
                            </Tooltip>
                        </Box>
                    </Zoom>
                ))}

                {/* Main Toggle Button */}
                <Fab
                    color="primary"
                    onClick={handleToggle}
                    sx={{
                        bgcolor: 'primary.main',
                        '&:hover': {
                            bgcolor: 'primary.dark',
                        },
                        height: '50px',
                        width: '50px'
                    }}
                >
                    {open ? <CloseIcon /> : <AddIcon />}
                </Fab>
            </Box>
        </>
    );
}

export default LoanFloatingActions;
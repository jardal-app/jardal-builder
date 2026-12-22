import React, { useEffect, useState } from 'react';
import {
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Collapse,
    Divider,
    Box,
    Tooltip,
    Avatar,
} from '@mui/material';
import { Menu as ExpandLess, ExpandMore, BookmarkRounded } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../Icon';
import './SideMenu.css';
import { ChevronLeftIcon } from '@heroicons/react/20/solid';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '@/app/store/store.slice';
import { useTranslation } from 'react-i18next';

const StyledDrawer = styled(Drawer)({});
const StyledListItemButton = styled(ListItemButton)({});
const StyledListItemIcon = styled(ListItemIcon)({});
const StyledListItemText = styled(ListItemText)({
    '& .MuiListItemText-primary': {
        fontSize: '14px'
    }
});

const MenuItem = ({
    item,
    isExpanded,
    checkPermissions,
    checkPermissionsMenu,
    openSubmenus,
    toggleSubmenu
}) => {
    const { t } = useTranslation();
    const location = useLocation();

    const verifyRuta = routeItem => {
        if (!routeItem || !routeItem.href) return false;
        if (routeItem.href[0] !== '/') {
            const currentPath = location.pathname.split('/').slice(0, -1).join('/');
            const routePath = '/dashboard/' + routeItem.href.split('/').slice(0, -1).join('/');
            return currentPath.includes(routePath);
        } else {
            return location.pathname === routeItem.href;
        }
    };

    const isChildActive = children => Array.isArray(children) && children.some(child => verifyRuta(child));
    const isCurrentActive = verifyRuta(item);
    const isParentSelected = item?.children && isChildActive(item.children);

    useEffect(() => {
        if (isParentSelected && !openSubmenus[item.name]) {
            toggleSubmenu(item.name);
        }
    }, [isParentSelected, item.name, openSubmenus, toggleSubmenu]);

    if (!item || !item.name) return null;

    if (!item?.children) {
        if (!checkPermissions?.(item?.permissions)) return null;
        if (!item.href) return null;

        return (
            <ListItem disablePadding sx={{ display: 'block' }}>
                <Tooltip title={!isExpanded ? t(item.name) : ''} placement="right">
                    <StyledListItemButton
                        component={Link}
                        to={item.href}
                        className={`side-menu-item ${isCurrentActive ? 'side-menu-item-selected' : ''}`}
                    >
                        <StyledListItemIcon className="side-menu-icon">
                            <Icon name={item.icon || 'HomeIcon'} className="h-6 w-6" />
                        </StyledListItemIcon>
                        <StyledListItemText
                            primary={t(item.name)}
                            className={`side-menu-text ${isExpanded ? 'expanded' : 'collapsed'}`}
                        />
                    </StyledListItemButton>
                </Tooltip>
            </ListItem>
        );
    }

    if (!checkPermissionsMenu?.(item?.permissions)) return null;

    const isOpen = openSubmenus[item.name] || false;

    return (
        <>
            <ListItem disablePadding sx={{ display: 'block' }}>
                <Tooltip title={!isExpanded ? t(item.name) : ''} placement="right">
                    <StyledListItemButton
                        onClick={() => toggleSubmenu(item.name)}
                        className={`side-menu-item side-menu-parent ${isParentSelected ? 'side-menu-item-selected' : ''}`}
                    >
                        <StyledListItemIcon className="side-menu-icon">
                            <Icon name={item.icon || 'FolderIcon'} className="h-6 w-6" />
                        </StyledListItemIcon>
                        <StyledListItemText
                            primary={t(item.name)}
                            className={`side-menu-text ${isExpanded ? 'expanded' : 'collapsed'}`}
                        />
                        {isExpanded && (isOpen ? <ExpandLess /> : <ExpandMore />)}
                    </StyledListItemButton>
                </Tooltip>
            </ListItem>

            <Collapse in={isOpen && isExpanded} timeout="auto" unmountOnExit>
                <List component="div" disablePadding className="side-menu-list">
                    {item.children?.map(child => {
                        if (!child || !child.name || !child.href) return null;
                        if (!checkPermissions?.(child?.permissions)) return null;

                        const isChildSelected = verifyRuta(child);

                        return (
                            <ListItem
                                key={child.href || child.name}
                                disablePadding
                                sx={{ display: 'block' }}
                                className="side-menu-child-list"
                            >
                                <Tooltip title={!isExpanded ? t(child.name) : ''} placement="right">
                                    <StyledListItemButton
                                        component={Link}
                                        to={child.href}
                                        className={`side-menu-item side-menu-child ${isChildSelected ? 'side-menu-item-selected' : ''}`}
                                    >
                                        <StyledListItemIcon className="side-menu-icon">
                                            <Icon name={child.icon || 'DocumentIcon'} className="h-5 w-5" />
                                        </StyledListItemIcon>
                                        <StyledListItemText
                                            primary={t(child.name)}
                                            className={`side-menu-text ${isExpanded ? 'expanded' : 'collapsed'}`}
                                        />
                                    </StyledListItemButton>
                                </Tooltip>
                            </ListItem>
                        );
                    })}
                </List>
            </Collapse>
        </>
    );
};

const SideMenu = ({
    checkPermissions,
    checkPermissionsMenu,
    navigation = [],
    adminNavigation = [],
}) => {

    const { t } = useTranslation();
    const [isExpanded, setIsExpanded] = useState(false);
    const [isFixed, setIsFixed] = useState(false);
    const [initFixed, setInitFixed] = useState(false);
    const [openSubmenus, setOpenSubmenus] = useState({});
    const dispatch = useDispatch();
    const storeUser = useSelector(state => state.store.user);
    const initials = (s = '') => s.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';

    const handleMouseEnter = () => {
        if (!isFixed && !initFixed) {
            setIsExpanded(true);
        }
    };

    const handleMouseLeave = () => {
        if (!isFixed && !initFixed) {
            setIsExpanded(false);
        }
    };

    const toggleFixedMenu = () => {
        if (!isFixed) {
            setIsExpanded(false);
            setInitFixed(true);
            setTimeout(() => {
                setIsFixed(!isFixed);
                setIsExpanded(!isFixed);
            }, 500);
            setTimeout(() => {
                setInitFixed(false);
            }, 1000);
        } else {
            setInitFixed(true);
            setIsFixed(!isFixed);
            setIsExpanded(!isFixed);
            setTimeout(() => {
                setInitFixed(false);
            }, 1000);
        }
    };

    const menuClass = isFixed ? 'w-65' : 'w-16';

    const toggleSubmenu = itemName => {
        setOpenSubmenus(prev => ({
            ...prev,
            [itemName]: !prev[itemName]
        }));
    };

    const onLogout = () => {
        dispatch(logout());
    };

    useEffect(() => {
        if (!isExpanded && !isFixed) {
            setOpenSubmenus({});
        }
    }, [isExpanded, isFixed]);

    return (
        <Box className={`no-print relative ${menuClass} transition-width duration-300 ease-in-out`}>
            <StyledDrawer
                variant="permanent"
                open={isExpanded}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className={`side-menu ${isExpanded ? 'expanded' : ''}`}
            >
                <div className={`fix-button ${isExpanded ? 'expanded' : 'collapsed'}`} onClick={() => toggleFixedMenu()}>
                    {isFixed ? <ChevronLeftIcon /> : <BookmarkRounded />}
                </div>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isExpanded ? 'flex-start' : 'center',
                        px: isExpanded ? 2 : 1,
                        py: 1.5,
                        minHeight: 48
                    }}
                >
                    <div className="flex gap-3 items-center">
                        <Avatar onClick={toggleFixedMenu}>{initials(storeUser?.name)}</Avatar>
                        <Link to="/dashboard/user/profile" className={`flex flex-col ${isExpanded ? 'block' : 'hidden'}`}>
                            <span className="side-menu-title uppercase">{t('Modules.user.Entity')}</span>
                            <span className="side-menu-user-name">{storeUser?.name || '—'}</span>
                        </Link>
                    </div>
                </Box>

                <div className="flex justify-center items-center px-3">
                    <div className="divider"></div>
                </div>

                <span className="side-menu-title uppercase px-3 pt-5">{t('Common.Menu')}</span>

                <List sx={{ px: 0, py: 1 }}>
                    {navigation.map(item => (
                        <MenuItem
                            key={item.name}
                            item={item}
                            isExpanded={isExpanded}
                            checkPermissions={checkPermissions}
                            checkPermissionsMenu={checkPermissionsMenu}
                            openSubmenus={openSubmenus}
                            toggleSubmenu={toggleSubmenu}
                            className="side-menu-item"
                        />
                    ))}
                </List>

                {checkPermissionsMenu(adminNavigation[0]?.permissions) && (
                    <>
                        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.12)', mx: 2 }} />
                        <List sx={{ px: 0, py: 1 }}>
                            {adminNavigation.map(item => (
                                <MenuItem
                                    key={item.name}
                                    item={item}
                                    isExpanded={isExpanded}
                                    checkPermissions={checkPermissions}
                                    checkPermissionsMenu={checkPermissionsMenu}
                                    openSubmenus={openSubmenus}
                                    toggleSubmenu={toggleSubmenu}
                                />
                            ))}
                        </List>
                    </>
                )}

                <div className="flex justify-center items-center px-3">
                    <div className="divider"></div>
                </div>

                <ListItem disablePadding sx={{ display: 'block' }}>
                    <Tooltip title={t('Common.SignOut')} placement="right">
                        <StyledListItemButton onClick={onLogout} className={`side-menu-item side-menu-item--red`}>
                            <StyledListItemIcon className="side-menu-icon">
                                <Icon name="ArrowRightOnRectangleIcon" className="h-6 w-6" />
                            </StyledListItemIcon>
                            <StyledListItemText
                                primary={t('Common.SignOut')}
                                className={`side-menu-text ${isExpanded ? 'expanded' : 'collapsed'}`}
                            />
                        </StyledListItemButton>
                    </Tooltip>
                </ListItem>
            </StyledDrawer>
        </Box>
    );
};

export default SideMenu;

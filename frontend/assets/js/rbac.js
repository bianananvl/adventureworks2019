(function enforceRBAC() {
    const path = window.location.pathname.toLowerCase();
    const isLogin = path === '/' || path.endsWith('index.html');
    const redirectHome = (target = '/') => {
        if (window.parent && window.parent !== window) window.parent.location.replace(target);
        else window.location.replace(target);
    };

    let session = null;
    try {
        const raw = localStorage.getItem('aw_session');
        if (raw) session = JSON.parse(raw);
    } catch {
        localStorage.removeItem('aw_session');
    }

    if (!session) {
        if (!isLogin) redirectHome('/');
        return;
    }

    const uname = (session.user || session.username || '').toLowerCase();
    const role = (session.role || '').toUpperCase();

    const PAGE_ROUTES = {
        executive: '/executive_central.html',
        sales: '/sales_analysis.html',
        customers: '/customer_profile.html',
        revenue_loss: '/revenue_loss.html',
        cost: '/cost_analysis.html',
        forecasting: '/forecasting.html'
    };

    const RBAC_MATRIX = {
        ADMINISTRATOR:     { label: 'System Administrator',             home: PAGE_ROUTES.executive,    pages: ['executive', 'sales', 'customers', 'revenue_loss', 'cost', 'forecasting', 'rbac', 'audit', 'settings', 'profile'], canExport: true, notes: 'full',   editSettings: true  },
        MANAGER:           { label: 'Executive Management (Manager)',   home: PAGE_ROUTES.executive,    pages: ['executive', 'sales', 'customers', 'revenue_loss', 'cost', 'forecasting', 'audit', 'settings', 'profile'],         canExport: true, notes: 'edit',   editSettings: false },
        SUPERVISOR:        { label: 'Department Operations Supervisor', home: PAGE_ROUTES.sales,        pages: ['sales', 'customers', 'forecasting', 'profile'],                                                                    canExport: true, notes: 'create', editSettings: false },
        SALES_ANALYST:     { label: 'Sales Department Analyst',         home: PAGE_ROUTES.sales,        pages: ['sales', 'forecasting', 'profile'],                                                                                 canExport: true, notes: 'view',   editSettings: false },
        CUSTOMER_ANALYST:  { label: 'Marketing & Customer Analyst',     home: PAGE_ROUTES.customers,    pages: ['customers', 'forecasting', 'profile'],                                                                             canExport: true, notes: 'view',   editSettings: false },
        FINANCIAL_ANALYST: { label: 'Financial & Pricing Analyst',      home: PAGE_ROUTES.revenue_loss, pages: ['revenue_loss', 'forecasting', 'profile'],                                                                          canExport: true, notes: 'view',   editSettings: false },
        COST_ANALYST:      { label: 'Manufacturing Cost Analyst',       home: PAGE_ROUTES.cost,         pages: ['cost', 'forecasting', 'profile'],                                                                                  canExport: true, notes: 'view',   editSettings: false }
    };

    const USERNAME_FALLBACKS = {
        admin: 'ADMINISTRATOR',
        manager: 'MANAGER',
        supervisor: 'SUPERVISOR',
        customer_analyst: 'CUSTOMER_ANALYST',
        financial_analyst: 'FINANCIAL_ANALYST',
        cost_analyst: 'COST_ANALYST'
    };

    let rules = RBAC_MATRIX[role];

    if (!rules && session.permissions) {
        const p = session.permissions;
        const permFlags = [
            ['executive', p.can_view_executive],
            ['sales', p.can_view_sales],
            ['customers', p.can_view_customers],
            ['revenue_loss', p.can_view_revenue_loss],
            ['cost', p.can_view_cost],
            ['forecasting', p.can_view_forecasting],
            ['rbac', p.can_view_rbac],
            ['audit', p.can_view_audit],
            ['settings', p.can_edit_settings]
        ];
        const pages = ['profile', ...permFlags.filter(([, ok]) => ok).map(([pg]) => pg)];
        const firstPage = pages.find(pg => PAGE_ROUTES[pg]) || 'forecasting';

        rules = {
            label: session.role_display || role,
            home: PAGE_ROUTES[firstPage],
            pages,
            canExport: !!p.can_export,
            notes: p.can_delete_reports ? 'full' : (p.can_edit_reports ? 'edit' : 'view'),
            editSettings: !!p.can_edit_settings
        };
    } else if (!rules) {
        rules = RBAC_MATRIX[USERNAME_FALLBACKS[uname] || 'SALES_ANALYST'];
    }

    window.CURRENT_RBAC = rules;
    window.CURRENT_SESSION = session;

    const normalizedPath = path.replace(/-/g, '_');
    if (!isLogin && !normalizedPath.includes('profile') && !rules.pages.some(p => normalizedPath.includes(p))) {
        window.location.replace(rules.home);
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const currentPage = (document.body.getAttribute('data-page') || '').toLowerCase();
        if (currentPage && currentPage !== 'profile' && !rules.pages.includes(currentPage)) {
            window.location.replace(rules.home);
            return;
        }

        if (rules.notes === 'view') {
            document.querySelectorAll('#save-config-form :is(input, select, textarea, button)')
                .forEach(el => { el.disabled = true; });
        }
    });
})();
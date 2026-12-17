window.Eventify = window.Eventify || {};

window.Eventify.App = (function () {
  const { DB, UI, LandingPage, AuthPage, OrganizerPage, ParticipantPage, AdminPage } = window.Eventify;
  let routeState = {};

  function getAppRoot() {
    return document.getElementById('app');
  }

  function navigateToRoleHome() {
    const user = DB.getSession();
    if (!user) {
      window.location.hash = '#login';
      return;
    }
    if (user.role === 'organizer') window.location.hash = '#organizer';
    else if (user.role === 'admin') window.location.hash = '#admin';
    else window.location.hash = '#participant';
  }

  function goTo(route, state = {}) {
    routeState = state || {};
    const targetHash = `#${route}`;
    if (window.location.hash === targetHash) {
      handleRoute();
    } else {
      window.location.hash = targetHash;
    }
  }

  function handleRoute() {
    const root = getAppRoot();
    if (!root) return;

    OrganizerPage.stopCamera();
    document.documentElement.style.setProperty('--primary', '#6C4CE3');

    const rawHash = (window.location.hash || '#home').replace(/^#/, '');
    const [route, param] = rawHash.split('/');
    const user = DB.getSession();
    const state = routeState;
    routeState = {};

    if (route === '' || route === 'home') {
      LandingPage.renderHome(root);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'explore') {
      LandingPage.renderExplore(root);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'event' && param) {
      LandingPage.renderPublicEventDetail(root, param);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'login') {
      AuthPage.renderLogin(root);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'register') {
      AuthPage.renderRegister(root);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'forgot-password') {
      AuthPage.renderForgotPassword(root);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'organizer') {
      if (!user) {
        UI.toast('Silakan login terlebih dahulu untuk membuka Organizer Dashboard.', 'warning');
        window.location.hash = '#login';
        return;
      }
      if (user.role !== 'organizer') {
        UI.toast('Halaman ini khusus untuk akun Organizer.', 'warning');
        navigateToRoleHome();
        return;
      }
      OrganizerPage.render(root, user, state);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'participant') {
      if (!user) {
        UI.toast('Silakan login terlebih dahulu.', 'warning');
        window.location.hash = '#login';
        return;
      }
      if (user.role !== 'participant') {
        UI.toast('Halaman ini khusus untuk akun Participant.', 'warning');
        navigateToRoleHome();
        return;
      }
      ParticipantPage.render(root, user, state);
      window.scrollTo(0, 0);
      return;
    }

    if (route === 'admin') {
      if (!user) {
        UI.toast('Silakan login sebagai Super Admin.', 'warning');
        window.location.hash = '#login';
        return;
      }
      if (user.role !== 'admin') {
        UI.toast('Akses ditolak: hanya untuk Super Admin.', 'error');
        navigateToRoleHome();
        return;
      }
      AdminPage.render(root, user, state);
      window.scrollTo(0, 0);
      return;
    }

    LandingPage.renderHome(root);
  }

  function init() {
    DB.load();
    window.addEventListener('hashchange', handleRoute);
    handleRoute();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { navigateToRoleHome, goTo };
})();

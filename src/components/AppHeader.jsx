import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './AppHeader.css';

const LANGUAGES = [
  {code : 'en', label: 'English'},
  {code : 'es', label: 'Español'},
  {code: 'zh-CN', label :'中文' },
  {code : 'bn', label: 'বাংলা'  },
  {code: 'vi', label: 'Tiếng Việt'},
];

export default function AppHeader() {
  const location = useLocation();
  const isKiosk = location.pathname.startsWith('/kiosk');
  const navigate = useNavigate();

  const [textSizePercent, setTextSizePercent] = useState(
    () => (localStorage.getItem('simpleView') == 'true' ? 130 : 100)
  );
  const [isHighContrastOn, setIsHighContrastOn] = useState(false);

  useEffect(() => {
    document.documentElement.style.fontSize = textSizePercent + '%';
  }, [textSizePercent]);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', isHighContrastOn);
  }, [isHighContrastOn]);

  useEffect(() => {
    const main = document.getElementById('main');
    if (main){
      main.setAttribute('tabindex', '-1');
      main.focus();
    }
  }, [location.pathname]);

  /*Google Translate*/
  useEffect(() => {
    if(document.getElementById('google-translate-script')) return;
    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {pageLanguage: 'en'},
        'google_translate_element'
      );
    };

    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
    script.async = true;
    document.body.appendChild(script);
  
  }, []);

  //Simple view
  const [isSimpleViewOn, setIsSimpleViewOn] = useState(
    () => localStorage.getItem('simpleView') == 'true'
  );

  const [activeLang, setActiveLang] = useState(() => {
    const match = document.cookie.match(/googtrans=\/en\?([^;]+)/);
    return match ? match[1] : 'en';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('simple-view', isSimpleViewOn && isKiosk);
    try{
      localStorage.setItem('simpleView', isSimpleViewOn);
      }
    catch{}
  }),[isSimpleViewOn, isKiosk];

  function makeTextBigger() {
    if (textSizePercent < 175) {
      setTextSizePercent((prev) => prev + 15);
    }
  }

  function makeTextSmaller() {
    if (textSizePercent > 70) {
      setTextSizePercent((prev) => prev - 15);
    }
  }

  function resetTextSize() {
    setTextSizePercent(100);
  }

  function toggleHighContrast() {
    setIsHighContrastOn((prev) => !prev);
  }

  function handleLanguage(code){
    setActiveLang(code)
    if (code == 'en'){
      document.cookie = 'googtrans=; expires = Thu, 01 Jan 1970 00;00;00 UTC; path =/;';
      window.location.reload();
      return
    }
    const select = document.querySelector('.goog-te-combo');
    if(!select)
      return;
    select.value = code;
    select.dispatchEvent(new Event('change'));
  }


  const pathname = location.pathname;
  const isPortal = pathname === '/';

  const modeTitles = {
    '/order': { name: 'Customer Ordering', icon: '🛍️' },
    '/customer': { name: 'Customer Ordering', icon: '🛍️' },
    '/kiosk': { name: 'Kiosk Ordering', icon: '🍵' },
    '/cashier': { name: 'Cashier POS', icon: '💳' },
    '/cashier/customize': { name: 'Cashier Customization', icon: '🎨' },
    '/cashier/cart': { name: 'Cashier Checkout', icon: '🛒' },
    '/cart': { name: 'Cashier Checkout', icon: '🛒' },
    '/kitchen': { name: 'Kitchen Display', icon: '🍳' },
    '/manager': { name: 'Manager Portal', icon: '📊' },
  };

  const currentMode = modeTitles[pathname] || { name: 'POS System', icon: '🍵' };
  const isCustomerOrderPage = pathname === '/order' || pathname === '/customer';
  const searchParams = new URLSearchParams(location.search);
  const currentView = searchParams.get('view') === 'mobile' ? 'mobile' : 'desktop';

  function handleViewChange(view) {
    navigate(`${pathname}?view=${view}`);
  }

  return (
    <header className={`app-header ${isCustomerOrderPage ? 'app-header--customer-order' : ''}`} role="banner">
      <a href="#main" className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById('main');
          if(main){
            main.setAttribute('tableindex', '-1');
            main.focus();
            main.scrollIntoView();
          }
        }}
        >Skip to main Content</a>
      <div className="app-header__left">
        {/*
        {!isPortal ? (
          
          <button
            type="button"
            className="app-header__portal-btn"
            onClick={() => navigate('/')}
            title="Return to Portal Home"
            aria-label="Return to Portal Home"
          >
            <span className="app-header__portal-arrow">←</span>
            <span>Return to Portal</span>
          </button>
          */}
        {isPortal && (
          <div className="app-header__brand">
            <span className="app-header__brand-icon">🍵</span>
            <span className="app-header__brand-name">Altruistic Leaf Juice POS</span>
          </div>
        )}

        {!isPortal && (
          <div className="app-header__mode-label">
            <span className="app-header__mode-icon">{currentMode.icon}</span>
            <span className="app-header__mode-name">{currentMode.name}</span>
          </div>
        )}

        {isCustomerOrderPage && (
          <div className="app-header__view-toggle" role="group" aria-label="Customer View Mode">
            <button
              type="button"
              className={`app-header__view-btn ${currentView === 'desktop' ? 'active' : ''}`}
              onClick={() => handleViewChange('desktop')}
              title="View full desktop website"
            >
              <span>🖥️</span>
              <span>Desktop</span>
            </button>
            <button
              type="button"
              className={`app-header__view-btn ${currentView === 'mobile' ? 'active' : ''}`}
              onClick={() => handleViewChange('mobile')}
              title="View simulated mobile phone"
            >
              <span>📱</span>
              <span>Mobile Sim</span>
            </button>
          </div>
        )}
      </div>

      <div className="app-header__right">
        <div className="app-header__a11y" role="toolbar" aria-label="Accessibility options">
          <span className="app-header__a11y-label">Text Size:</span>
          <div className="app-header__a11y-group">
            <button
              type="button"
              className="app-header__btn"
              onClick={makeTextSmaller}
              title="Decrease text size"
              aria-label="Decrease text size"
            >
              A-
            </button>
            <button
              type="button"
              className="app-header__btn app-header__btn--reset"
              onClick={resetTextSize}
              title="Reset text size to 100%"
              aria-label={`Reset text size (currently ${textSizePercent}%)`}
            >
              {textSizePercent}%
            </button>
            <button
              type="button"
              className="app-header__btn"
              onClick={makeTextBigger}
              title="Increase text size"
              aria-label="Increase text size"
            >
              A+
            </button>
          </div>

          <div className="app-header__divider" aria-hidden="true" />

          <button
            type="button"
            className={`app-header__btn app-header__btn--contrast ${
              isHighContrastOn ? 'app-header__btn--active' : ''
            }`}
            onClick={toggleHighContrast}
            aria-pressed={isHighContrastOn}
            title="Toggle high contrast mode"
          >
            <span aria-hidden="true">🌓</span>
            <span>High Contrast</span>
          </button>

          {isKiosk && (
          <button
            type = "button"
            className = {`app-header__btn app-header__btn--contrast ${isSimpleViewOn ? 'app-header__btn--active' : ''}`}
            onClick={() => {

              setTextSizePercent(isSimpleViewOn ? 100 : Math.max(textSizePercent, 130));
              setIsSimpleViewOn((prev) => !prev);
          
          }}
            aria-pressed = {isSimpleViewOn}
            title="Toggle Simple View"
          >
            <span>Simple View</span>
          </button>
          )}
          {isKiosk && isSimpleViewOn && (
            <div className = "app-header__lang-group" role = "group" aria-label = "Choose language" translate = "no">
              {LANGUAGES.map(({code,label}) => (
                <button
                    key = {code}
                    type = "button"
                    lang = {code}
                    className = "app-header__btn app-header__lang-btn"
                    onClick = {() => handleLanguage(code)}
                >
                  {label}
                </button>
              ))}
              </div>
          )}

        <div id = "google_translate_element" className="app-header__translate"
              style = {{ display: isKiosk && isSimpleViewOn ? 'none' : undefined}}
        ></div>

        </div>
      </div>
    </header>
  );
}

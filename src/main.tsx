import {createRoot} from 'react-dom/client';
import './app/globals.css';
import './app/mobile.css';
import './platform/platform.css';
import App from './platform/App';
import ResponsiveTables from './app/responsive-tables';
import {installMerchApi} from './platform/merch-api';
installMerchApi();
createRoot(document.getElementById('root')!).render(<><App/><ResponsiveTables/></>);

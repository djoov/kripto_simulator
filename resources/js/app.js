import '../css/app.css';
import Alpine from 'alpinejs';
import { simulator } from './simulator.js';

Alpine.data('simulator', simulator);
Alpine.start();

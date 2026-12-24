process.env.PORT ||= '3100';
require('./lan.cjs').configureLan();
require('./sunum.cjs');

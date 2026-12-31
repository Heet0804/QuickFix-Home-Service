const {defineConfig,devices}=require('@playwright/test');

module.exports=defineConfig({
    testDir:'.',
    use:{
        baseURL:process.env.QF_BASE_URL||'https://app.getquickfix.in',
        trace:'off'
    },
    projects:[
        {name:'desktop',use:{...devices['Desktop Chrome']}},
        {name:'mobile',use:{...devices['Pixel 7']}}
    ]
});

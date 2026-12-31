const {test,expect}=require('@playwright/test');

test('Public landing and guest access gate',async({page})=>{
    await page.goto('/');
    await expect(page).toHaveURL(/landing/);
    await expect(page.getByRole('heading',{level:1})).toBeVisible();

    await page.goto('/customer');
    await expect(page.getByRole('link',{name:/login/i}).first()).toBeVisible();

    await page.goto('/admin');
    await expect(page).toHaveURL(/landing/);
});

for(const role of ['customer','worker','admin']){
    test(role+' login and route authorization',async({page})=>{
        const email=process.env['QF_'+role.toUpperCase()+'_EMAIL'];
        const password=process.env['QF_'+role.toUpperCase()+'_PASSWORD'];

        test.skip(!email||!password,'Set dedicated test-account credentials');

        await page.goto('/auth?role='+(role==='worker'?'worker':'user')+'&form=login');

        await page.locator('#lEmail').fill(email);
        await page.locator('#lPass').fill(password);
        await page.locator('#loginBtn').click();

        if(role==='admin'){
            await expect(page.locator('#gateMfaCode')).toBeVisible({timeout:30000});
            return;
        }

        const target=role==='customer'?/customer|index/:/professional\/dashboard|worker-dashboard/;

        await expect(page).toHaveURL(target,{timeout:30000});
        await page.goto('/admin');
        await expect(page).toHaveURL(target,{timeout:30000});
    });
}

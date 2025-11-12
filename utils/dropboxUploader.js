const Dropbox = require('dropbox').Dropbox;
const fs = require('fs');
const fetch = require('node-fetch');
const path = require('path');

// Ganti dengan access token dari Dropbox App yang kamu buat
const DROPBOX_ACCESS_TOKEN = 'sl.u.AFsbYSmrxmswcqMYHPvJhSO6zd-h5QBm_j84kyxLZIXEk__dqTHncuhLzSSUEQnupgk2gQsFA7NNl7C5jqY4-lcCIZcohC4X4BR610n1dv4twSD8AnKhNs8uDuPRc31oPdW-mMkf4I7eRr0iQohUlTzIG8Xn4kg9FshHva1aXLnuJDqCF2125LS9x1MRWL3qyI2Ma8_Tm2pBs1V8zPLIrcP6IQTmP7PGD56qcIYxcEyx3E0rWVtMsjH4pUSBi4YXi0X1-h8jxKWpuy7EcCo95g-fAwB2vNDjQTLL7vIsVInAex8rKRKvO8IQgn-bO4z7IHlC0inqbddGn6BhFcjYwkzgn3bfQTDEbYHpeJiRRwzGZ0nXxwnDzj6Q3aspUYtllU63myVJgZct2ZtoQ2ZObNDbQ-sC3iXi8Cg2Imw_S_RKxxGaV94MiPEh9R0smBC-0UOPWg1wuon-IplU9wy3NtmcVAffRFFKfxTqLQjpgZChUVJmP9snk2FBBcKQzE48rCdOM-vmhXtdwKHOeXtCitClepjNgeeMcKsi5cfu-ALYuaflmOu9JYvudsO5smciWn6XUmk1Dm78tk4NpxG4rzkLeHDakx03phXayJHkQ_dJW_xE2TsWH8cSMyNFKMhOo_wxK9UQgMyLLS_cgjHybhhRFyQRr5gN2kEwphq17m52yKaC_-ojsxZKzjbtX6tMjbGMHTWD6PA4CYiuJyfx8GZqnGlVgRV4ECJCiVIMFCIC3koKvdVSkqQaFrEIbnjlSPL2237ODsSkKH8gDyHmCBqTZHUNhlvSKlcHuaUFwptyhvi74XXQKrYKOYMeY_3x_wrqRPFwXURK-8rqp8Ux9ClqvRghvpB201RAtXn859lCneW72AAahPf49T9a3ZvRybvHdFBY-xPSz_lUrjrw1df7jqfGAGny_E5KRnrvEIuzD_oVSusY0_Z_L5QygUGP-WUBoOyZMfDcm4pncfE-XJoi1E7qZMovv9P8DBdwIOlhovuUw_rme3hG9BrmEUgdNtYE3L4b5dVCypccARLZzKf7c21xSmMnJ0eQzC8WMOvarApXnbOteXckIn2Iqzi52RAEmNIeSZkQMULoN041UMiIJLMiPtYziu4DOwxYLJHonG1PZF0dJmajQCt33M_x7KjI4epXYr1l6zG-Cx-slh8MrhEWa9AFOBAGxqeaZaNQq-iYVOz3dOnc3MoPZ0XrAiCcrPS__8z2Tc71JQERY7zVxMI1fB4_C2s-oBFPYT6ajwFzAzLphwPugVdy5stQGDXaK18xYZfyhPexmuXfn3KPuYFZZkxSVM1p7hIg8LQ66-KREQelpacOMoQEnu9FnORYKl2-ibvJQBXwKLpJMEseh3b4xZKYyz4aOQAza6NAglVUTII0VQghlTjxuMyn2ADGFggbY1MMr6HdLfoUtsQdNu_7pUvT7Pfc3BBKexT0ln68yC_2oeWFbiGNM4G7jLE5J2N5bVkbxYwLRn_kdMDD';

const uploadToDropbox = async (filePath, dropboxDestination) => {
  const dbx = new Dropbox({ accessToken: DROPBOX_ACCESS_TOKEN, fetch });

  const fileContent = fs.readFileSync(filePath);

  try {
    const response = await dbx.filesUpload({
      path: dropboxDestination,
      contents: fileContent,
      mode: 'overwrite'
    });

    console.log('✅ Berhasil upload ke Dropbox:', response.result.path_display);
  } catch (error) {
    console.error('❌ Upload gagal:', error);
  }
};

module.exports = uploadToDropbox;

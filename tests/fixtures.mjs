const INTEL_HEADERS = `
<tr><th rowspan="3">Processor<br>branding</th><th rowspan="3">Model</th><th colspan="4">P-core (performance)</th><th colspan="3">E-core (efficiency)</th><th colspan="2">Integrated GPU</th><th rowspan="3">Smart Cache</th><th colspan="2">TDP</th><th rowspan="3">Release<br>date</th><th rowspan="3">MSRP</th></tr>
<tr><th rowspan="2">Cores<br>(Threads)</th><th colspan="3">Clock rate (GHz)</th><th rowspan="2">Cores<br>(Threads)</th><th colspan="2">Clock rate (GHz)</th><th rowspan="2">Model</th><th rowspan="2">Clock (MHz)</th><th rowspan="2">Base</th><th rowspan="2">Max.<br>Turbo</th></tr>
<tr><th>Base</th><th>Turbo</th><th>TVB</th><th>Base</th><th>Turbo</th></tr>`;

export const INTEL_PAGE = `<div class="mw-parser-output">
<h3 id="Raptor_Lake-S">Raptor Lake-S</h3>
<table class="wikitable">${INTEL_HEADERS}
<tr><th rowspan="3">Core i7</th><th>13700K</th><td>8 (16)</td><td>3.4</td><td>5.4</td><td>—N/a</td><td>8 (8)</td><td>2.5</td><td>4.2</td><td>UHD 770</td><td>300–1600</td><td>30 MB</td><td>125 W</td><td>253 W</td><td>October 2022</td><td>US $409</td></tr>
<tr><th>13700F</th><td>8 (16)</td><td>2.1</td><td>5.2</td><td>—N/a</td><td>8 (8)</td><td>1.5</td><td>4.1</td><td colspan="2">—N/a</td><td>30 MB</td><td>65 W</td><td>219 W</td><td>January 2023</td><td>US $359</td></tr>
<tr><th>13700</th><td>8 (16)</td><td>2.1</td><td>5.2</td><td>—N/a</td><td>8 (8)</td><td>1.5</td><td>4.1</td><td>UHD 770</td><td>300–1600</td><td>30 MB</td><td>65 W</td><td>219 W</td><td>January 2023</td><td>US $384</td></tr>
</table>
<h3 id="Alder_Lake-S">Alder Lake-S</h3>
<table class="wikitable">${INTEL_HEADERS}
<tr><th>Core i5</th><th>12400F</th><td>6 (12)</td><td>2.5</td><td>4.4</td><td>—N/a</td><td colspan="3">—N/a</td><td colspan="2">—N/a</td><td>18 MB</td><td>65 W</td><td>117 W</td><td>January 2022</td><td>US $192</td></tr>
</table></div>`;

const INTEL_MOBILE_HEADERS = `
<tr><th>Processor branding</th><th>Model</th><th>P-core (performance)<br>Cores (Threads)</th><th>P-core (performance)<br>Clock rate (GHz) Base</th><th>P-core (performance)<br>Clock rate (GHz) Turbo</th><th>E-core (efficiency)<br>Cores (Threads)</th><th>E-core (efficiency)<br>Clock rate (GHz) Base</th><th>E-core (efficiency)<br>Clock rate (GHz) Turbo</th><th>Integrated GPU Model</th><th>Smart Cache</th><th>TDP Base</th><th>TDP Max. Turbo</th><th>Release date</th></tr>`;

export const INTEL_MOBILE_PAGE = `<div class="mw-parser-output">
<h3 id="Raptor_Lake-P">Raptor Lake-P</h3>
<table class="wikitable">${INTEL_MOBILE_HEADERS}
<tr><th>Core i7</th><th>1360P</th><td>4 (8)</td><td>2.2</td><td>5.0</td><td>8 (8)</td><td>1.6</td><td>3.7</td><td>Iris Xe (96 EU)</td><td>18 MB</td><td>28 W</td><td>64 W</td><td>January 2023</td></tr>
</table>
<h3 id="Raptor_Lake-HX">Raptor Lake-HX</h3>
<table class="wikitable">${INTEL_MOBILE_HEADERS}
<tr><th>Core i9</th><th>13980HX</th><td>8 (16)</td><td>2.2</td><td>5.6</td><td>16 (16)</td><td>1.6</td><td>4.0</td><td>UHD Graphics (32 EU)</td><td>36 MB</td><td>55 W</td><td>157 W</td><td>January 2023</td></tr>
</table>
<h3 id="Meteor_Lake-H">Meteor Lake-H</h3>
<table class="wikitable">${INTEL_MOBILE_HEADERS}
<tr><th>Core Ultra 7</th><th>155H</th><td>6 (12)</td><td>1.4</td><td>4.8</td><td>8 (8)</td><td>0.9</td><td>3.8</td><td>Intel Arc (8 Xe-cores)</td><td>24 MB</td><td>28 W</td><td>115 W</td><td>December 2023</td></tr>
</table></div>`;

export const AMD_PAGE = `<div class="mw-parser-output">
<h2 id="Ryzen_5000_series">Ryzen 5000 series</h2>
<h3 id="Vermeer_(5000_series,_Zen_3_based)">Vermeer (5000 series, Zen 3 based)</h3>
<table class="wikitable">
<tr><th colspan="2" rowspan="2">Branding and model</th><th rowspan="2">Cores<br>(threads)</th><th colspan="2">Clock rate (GHz)</th><th rowspan="2">L3 cache<br>(total)</th><th rowspan="2">TDP</th><th rowspan="2">Chiplets</th><th rowspan="2">Core<br>config</th><th rowspan="2">Thermal<br>solution</th><th rowspan="2">Release<br>date</th><th rowspan="2">MSRP</th></tr>
<tr><th>Base</th><th>Boost</th></tr>
<tr><th>Ryzen 9</th><th>5950X</th><td>16 (32)</td><td>3.4</td><td>4.9</td><td>64 MB</td><td>105 W</td><td>2 × CCD</td><td>2 × 8</td><td>—N/a</td><td>Nov 5, 2020</td><td>US $799</td></tr>
</table>
<h2 id="Ryzen_7000_series">Ryzen 7000 series</h2>
<h3 id="Raphael_(7000_series,_Zen_4/RDNA2_based)">Raphael (7000 series, Zen 4/RDNA2 based)</h3>
<table class="wikitable">
<tr><th colspan="2" rowspan="2">Branding and model</th><th rowspan="2">Cores<br>(threads)</th><th colspan="2">Clock rate (GHz)</th><th rowspan="2">L3 cache<br>(total)</th><th rowspan="2">Chiplets</th><th rowspan="2">Core<br>config</th><th rowspan="2">TDP</th><th rowspan="2">Thermal<br>solution</th><th rowspan="2">Release<br>date</th><th rowspan="2">MSRP</th></tr>
<tr><th>Base</th><th>Boost</th></tr>
<tr><th>Ryzen 7</th><th>7800X3D</th><td>8 (16)</td><td>4.2</td><td>5.0</td><td>96 MB</td><td>1 × CCD</td><td>1 × 8</td><td>120 W</td><td>—N/a</td><td>Apr 6, 2023</td><td>US $449</td></tr>
</table></div>`;

const AMD_MOBILE_HEADERS = `
<tr><th colspan="2" rowspan="2">Branding and model</th><th rowspan="2">CPU cores<br>(threads)</th><th colspan="3">CPU clock rate (GHz)</th><th rowspan="2">L3 cache<br>(total)</th><th rowspan="2">Core<br>config</th><th rowspan="2">GPU<br>Model</th><th rowspan="2">GPU<br>Clock (GHz)</th><th rowspan="2">GPU config</th><th rowspan="2">TDP</th><th rowspan="2">Release<br>date</th></tr>
<tr><th>Base</th><th>Boost (Single Core)</th><th>Boost (All Core)</th></tr>`;

export const AMD_MOBILE_PAGE = `<div class="mw-parser-output">
<h2 id="Mobile_processors">Mobile processors</h2>
<h3 id="Ryzen_5000_series_2">Ryzen 5000 series</h3>
<h4 id="Cezanne_and_Barceló_(Zen_3/GCN5_based)">Cezanne and Barceló (Zen 3/GCN5 based)</h4>
<table class="wikitable">${AMD_MOBILE_HEADERS}
<tr><th>Ryzen 7</th><th>5800H</th><td>8 (16)</td><td>3.2</td><td>4.4</td><td>—N/a</td><td>16 MB</td><td>1 × 8</td><td>Radeon Graphics</td><td>2.0</td><td>512:32:8 8 CUs</td><td>35–54 W</td><td>Jan 12, 2021</td></tr>
<tr><th>Ryzen 9</th><th>5900HX</th><td>8 (16)</td><td>3.3</td><td>4.6</td><td>—N/a</td><td>16 MB</td><td>1 × 8</td><td>Radeon Graphics</td><td>2.1</td><td>512:32:8 8 CUs</td><td>35–54 W</td><td>Jan 12, 2021</td></tr>
</table>
<h3 id="Ryzen_7000_series_2">Ryzen 7000 series</h3>
<h4 id="Rembrandt-R_(7035_series,_Zen_3+/RDNA2_based)">Rembrandt-R (7035 series, Zen 3+/RDNA2 based)</h4>
<table class="wikitable">${AMD_MOBILE_HEADERS}
<tr><th>Ryzen 7</th><th>7735HS</th><td>8 (16)</td><td>3.2</td><td>4.75</td><td>—N/a</td><td>16 MB</td><td>1 × 8</td><td>Radeon 680M</td><td>2.2</td><td>768:48:12 12 CUs</td><td>35–54 W</td><td>April 30, 2023</td></tr>
</table>
<h4 id="Barcelo-R_(7030_series,_Zen_3/GCN5_based)">Barcelo-R (7030 series, Zen 3/GCN5 based)</h4>
<table class="wikitable">${AMD_MOBILE_HEADERS}
<tr><th>Ryzen 7</th><th>(PRO) 7730U</th><td>8 (16)</td><td>2.0</td><td>4.5</td><td>—N/a</td><td>16 MB</td><td>1 × 8</td><td>Radeon Graphics</td><td>2.0</td><td>512:32:8 8 CUs</td><td>15 W</td><td>January 4, 2023</td></tr>
</table></div>`;

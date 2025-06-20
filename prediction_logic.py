# prediction_logic.py
import pandas as pd
import numpy as np
import joblib
import pycountry

# Muat artifacts dan data sekali saja saat modul diimpor
preprocessor = joblib.load('processed/preprocessor.joblib')
model = joblib.load('processed/multi_output_rf_model.joblib')
df_kb = pd.read_csv('datasets/Global_AI_Content_Impact_Dataset.csv')
fill_df = pd.read_csv('datasets/yang ilang isi.csv')

# --- Siapkan Knowledge Base (KB) ---
manual_iso = {'uk': 'GBR', 'usa': 'USA', 'south korea': 'KOR'}


def name_to_iso3(name):  # ... (fungsi yang sama dari notebook)
    key = name.strip().lower()
    if key in manual_iso:
        return manual_iso[key]
    try:
        return pycountry.countries.lookup(name).alpha_3
    except LookupError:
        return None


df_kb['ISO3'] = df_kb['Country'].map(name_to_iso3)
fill_df = fill_df.rename(
    columns={'GDP_per_Capita': 'GDP_fill', 'Population': 'Pop_fill'})
df_kb = df_kb.merge(fill_df[['Country', 'Year', 'GDP_fill', 'Pop_fill']], on=[
                    'Country', 'Year'], how='left')
df_kb['GDP_per_Capita'] = df_kb.get('GDP_per_Capita', pd.Series(
    index=df_kb.index)).fillna(df_kb['GDP_fill'])
df_kb['Population'] = df_kb.get('Population', pd.Series(
    index=df_kb.index)).fillna(df_kb['Pop_fill'])
for grp in ['Country', 'Industry']:
    stats = df_kb.groupby(grp)['AI Adoption Rate (%)'].agg(['mean', 'std']).rename(
        columns={'mean': f'{grp}_Adopt_Mean', 'std': f'{grp}_Adopt_Std'})
    df_kb = df_kb.merge(stats, on=grp, how='left')


def predict_impact(country, industry, start_year, end_year, start_rate, end_rate):
    # ... (Salin seluruh isi fungsi predict_impact dari notebook ke sini) ...
    # Pastikan fungsi ini me-return DataFrame hasil prediksi
    # ...
    # (isi fungsi lengkap sama seperti jawaban saya sebelumnya)
    # ...
    years = np.arange(start_year, end_year + 1)
    adoption_rates = np.linspace(start_rate, end_rate, num=len(years))

    predictions = []

    for i, year in enumerate(years):
        current_rate = adoption_rates[i]
        input_data = pd.DataFrame({'Country': [country], 'Industry': [industry], 'Year': [
                                  year], 'AI Adoption Rate (%)': [current_rate]})

        kb_slice = df_kb[(df_kb['Country'] == country) &
                         (df_kb['Industry'] == industry)]
        closest_year_data = kb_slice.iloc[(
            kb_slice['Year'] - year).abs().argsort()[:1]]

        input_data['GDP_per_Capita'] = closest_year_data['GDP_per_Capita'].values[0]
        input_data['Population'] = closest_year_data['Population'].values[0]
        input_data['AI-Generated Content Volume (TBs per year)'] = kb_slice['AI-Generated Content Volume (TBs per year)'].mean()

        input_data['Country_Adopt_Mean'] = closest_year_data['Country_Adopt_Mean'].values[0]
        input_data['Country_Adopt_Std'] = closest_year_data['Country_Adopt_Std'].values[0]
        input_data['Industry_Adopt_Mean'] = closest_year_data['Industry_Adopt_Mean'].values[0]
        input_data['Industry_Adopt_Std'] = closest_year_data['Industry_Adopt_Std'].values[0]

        if i == 0:
            prev_year_data = kb_slice[kb_slice['Year'] == year - 1]
            lag_1 = prev_year_data['AI Adoption Rate (%)'].values[0] if not prev_year_data.empty else current_rate
        else:
            lag_1 = adoption_rates[i - 1]

        input_data['Adoption_Lag1'] = lag_1
        input_data['Adoption_Growth'] = (
            current_rate - lag_1) / lag_1 if lag_1 != 0 else 0
        input_data['Adoption_Rolling2'] = (current_rate + lag_1) / 2

        input_data['Adopt_x_Volume'] = input_data['AI Adoption Rate (%)'] * \
            input_data['AI-Generated Content Volume (TBs per year)']
        input_data['Volume_per_Adopt'] = input_data['AI-Generated Content Volume (TBs per year)'] / \
            input_data['AI Adoption Rate (%)'] if current_rate != 0 else 0

        input_data['Adopt_vs_CountryAvg'] = input_data['AI Adoption Rate (%)'] - \
            input_data['Country_Adopt_Mean']
        input_data['Adopt_vs_IndustryAvg'] = input_data['AI Adoption Rate (%)'] - \
            input_data['Industry_Adopt_Mean']

        expected_cols = ['AI Adoption Rate (%)', 'AI-Generated Content Volume (TBs per year)', 'Population', 'GDP_per_Capita', 'Adoption_Lag1', 'Adoption_Growth', 'Adoption_Rolling2', 'Adopt_x_Volume',
                         'Volume_per_Adopt', 'Country_Adopt_Mean', 'Country_Adopt_Std', 'Industry_Adopt_Mean', 'Industry_Adopt_Std', 'Adopt_vs_CountryAvg', 'Adopt_vs_IndustryAvg', 'Country', 'Industry']
        input_data_ordered = input_data[expected_cols]

        X_prepared = preprocessor.transform(input_data_ordered)
        y_pred = model.predict(X_prepared)

        result = {'Year': year, 'AI Adoption Rate (%)': current_rate, 'Predicted Job Loss (%)': y_pred[
            0, 0], 'Predicted Revenue Increase (%)': y_pred[0, 1], 'Predicted Consumer Trust (%)': y_pred[0, 2]}
        predictions.append(result)

    return pd.DataFrame(predictions)

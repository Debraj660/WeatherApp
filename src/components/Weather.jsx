import React, { useState, useEffect } from 'react'
import './Weather.css'
import search_icon from '../assets/search.png'
import clear_icon from '../assets/clear.png'
import cloud_icon from '../assets/cloud.png'
import drizzle_icon from '../assets/drizzle.png'
import humidity_icon from '../assets/humidity.png'
import rain_icon from '../assets/rain.png'
import snow_icon from '../assets/snow.png'
import wind_icon from '../assets/wind.png'

// map Open‑Meteo weather codes → your icons
function mapCodeToIcon(code) {
  if (code === 0)               return clear_icon
  if (code >= 1 && code <= 3)   return cloud_icon
  if (code >= 45 && code <= 48) return cloud_icon
  if (code >= 51 && code <= 67) return drizzle_icon
  if (code >= 71 && code <= 77) return snow_icon
  if (code >= 80 && code <= 82) return rain_icon
  if (code >= 85 && code <= 86) return snow_icon
  if (code >= 95 && code <= 99) return cloud_icon
  return clear_icon
}

export default function Weather() {
  const [weather, setWeather] = useState({
    icon: clear_icon,
    temp: '--',
    city: '—',
    humidity: '--',
    wind: '--',
  })
  const [error, setError] = useState('')

  const search = async (cityName) => {
    try {
      setError('')
      // 1) geocode
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityName
        )}&count=1`
      )
      const geoJson = await response.json()
      if (!geoJson.results?.length) {
        throw new Error('City not found')
      }
      const { latitude, longitude, name } = geoJson.results[0]

      // 2) fetch current weather + hourly humidity
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
          `&longitude=${longitude}` +
          `&current_weather=true` +
          `&hourly=relativehumidity_2m` +
          `&timezone=auto`
      )
      const wx = await weatherRes.json()

      if (!wx.current_weather) {
        throw new Error('Weather data unavailable')
      }

      // pick first hourly humidity point (should align with current time)
      const humIdx = wx.hourly.time.findIndex(
        (t) => t === wx.current_weather.time
      )
      const humidity =
        humIdx >= 0
          ? wx.hourly.relativehumidity_2m[humIdx]
          : wx.hourly.relativehumidity_2m[0]

      setWeather({
        icon: mapCodeToIcon(wx.current_weather.weathercode),
        temp: `${Math.round(wx.current_weather.temperature)}°C`,
        city: name,
        humidity: `${Math.round(humidity)}%`,
        wind: `${Math.round(wx.current_weather.windspeed)} km/h`,
      })
    } catch (err) {
      console.error(err)
      setError(err.message)
    }
  }

  useEffect(() => {
    search('s')
  }, [])

  return (
    <div>
      <div className="weather">
        <div className="search_bar">
          <input
            type="text"
            placeholder="search"
            onKeyDown={(e) => {
              if (e.key === 'Enter') search(e.currentTarget.value)
            }}
          />
          <img
            src={search_icon}
            alt="search"
            onClick={() => {
              const input = document.querySelector('.search_bar input')
              if (input) search(input.value)
            }}
            style={{ cursor: 'pointer' }}
          />
        </div>
        <img src={weather.icon} alt="" className="weather-icon" />
        <p className="temperature">{weather.temp}</p>
        <p className="city">{weather.city}</p>

        <div className="weather-data">
          <div className="col">
            <img src={humidity_icon} alt="" />
            <div>
              <p>{weather.humidity}</p>
              <span>Humidity</span>
            </div>
          </div>
          <div className="col">
            <img src={wind_icon} alt="" />
            <div>
              <p>{weather.wind}</p>
              <span>Wind Speed</span>
            </div>
          </div>
        </div>

        {error && <p className="error">Error: {error}</p>}
      </div>
    </div>
  )
}
